/**
 * ROSCA Protocol — Crank Service
 *
 * Automated off-chain service that monitors active pods and:
 * 1. Slashes members who missed their contribution after the cycle deadline
 * 2. Triggers rotation to advance the pod to the next round
 *
 * Designed to run as a standalone process on a Linux VPS.
 *
 * Usage:
 *   cp .env.example .env   # fill in your values
 *   npm install
 *   npm start
 */

import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorProvider, Wallet } from "@coral-xyz/anchor";
import {
  Connection,
  Keypair,
  PublicKey,
  clusterApiUrl,
} from "@solana/web3.js";
import { getAssociatedTokenAddress, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import * as fs from "fs";
import * as path from "path";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const CLUSTER = process.env.SOLANA_CLUSTER || "devnet";
const RPC_URL =
  process.env.SOLANA_RPC_URL ||
  (CLUSTER === "localnet"
    ? "http://localhost:8899"
    : clusterApiUrl(CLUSTER as any));
const KEYPAIR_PATH =
  process.env.CRANK_KEYPAIR_PATH || "../keys/crank-signer.json";
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL_MS || "60000", 10);
const PROGRAM_ID = new PublicKey(
  process.env.PROGRAM_ID || "55ZThDTtNxfZhGVTgfxm6jdR2VhPzRnUf6Rhj7q7qbaM",
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function loadKeypair(filePath: string): Keypair {
  const resolved = path.resolve(__dirname, filePath);
  const keyData = JSON.parse(fs.readFileSync(resolved, "utf-8"));
  return Keypair.fromSecretKey(Uint8Array.from(keyData));
}

function log(level: string, msg: string, data?: Record<string, any>) {
  const timestamp = new Date().toISOString();
  const extra = data ? ` ${JSON.stringify(data)}` : "";
  console.log(`[${timestamp}] [${level}] ${msg}${extra}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Pod Status enum (mirrors Rust PodStatus)
// ---------------------------------------------------------------------------

enum PodStatus {
  Forming = 0,
  Active = 1,
  Paused = 2,
  Completed = 3,
  Disputed = 4,
}

// ---------------------------------------------------------------------------
// Core Crank Logic
// ---------------------------------------------------------------------------

async function runCrankCycle(
  program: Program,
  crankKeypair: Keypair,
  connection: Connection,
) {
  const now = Math.floor(Date.now() / 1000);

  // 1. Fetch ALL PodAccounts
  //    We can't use memcmp on the status field because it comes after
  //    two variable-length Vec<Pubkey> fields (members, rotation_order).
  //    Instead, fetch all and filter in-memory.
  log("INFO", "Fetching all pod accounts...");
  let allPods: any[];
  try {
    allPods = await program.account.podAccount.all();
  } catch (err: any) {
    log("ERROR", "Failed to fetch pod accounts", { error: err.message });
    return;
  }

  // 2. Filter to active pods whose cycle has expired
  const expiredPods = allPods.filter((p: any) => {
    const pod = p.account;
    return (
      pod.status &&
      Object.keys(pod.status)[0] === "active" &&
      pod.cycleEndTimestamp.toNumber() <= now
    );
  });

  if (expiredPods.length === 0) {
    log("INFO", `No expired pods found. (${allPods.length} total pods scanned)`);
    return;
  }

  log(
    "INFO",
    `Found ${expiredPods.length} expired pod(s) out of ${allPods.length} total`,
  );

  // 3. Process each expired pod
  for (const podEntry of expiredPods) {
    const podPda = podEntry.publicKey as PublicKey;
    const pod = podEntry.account;
    const podId = pod.podId as PublicKey;

    log("INFO", `Processing pod: ${podId.toBase58()}`, {
      round: pod.currentRound,
      members: pod.members.length,
      contributed: pod.contributionsThisRound,
    });

    // --- 3a. Slash non-contributors ---
    const members = pod.members as PublicKey[];
    const contributionsBitmap = (pod.contributionsBitmap as anchor.BN).toNumber();
    const ejectedBitmap = (pod.ejectedBitmap as anchor.BN).toNumber();

    for (let i = 0; i < members.length; i++) {
      const didContribute = (contributionsBitmap >> i) & 1;
      const isEjected = (ejectedBitmap >> i) & 1;

      if (!didContribute && !isEjected) {
        const memberWallet = members[i];
        const memberPda = PublicKey.findProgramAddressSync(
          [Buffer.from("member"), memberWallet.toBuffer()],
          program.programId,
        )[0];

        try {
          const tx = await program.methods
            .slashMember()
            .accounts({
              caller: crankKeypair.publicKey,
              podAccount: podPda,
              memberAccount: memberPda,
            })
            .signers([crankKeypair])
            .rpc();

          log("INFO", `Slashed member ${memberWallet.toBase58()}`, {
            pod: podId.toBase58(),
            tx,
          });
        } catch (err: any) {
          log("WARN", `Failed to slash member ${memberWallet.toBase58()}`, {
            pod: podId.toBase58(),
            error: err.message,
          });
        }
      }
    }

    // --- 3b. Trigger Rotation ---
    // Determine the winner's USDC ATA for the payout
    const rotationOrder = pod.rotationOrder as PublicKey[];
    const rotationIndex = pod.rotationIndex as number;

    // For Round 0 (security deposit), no real payout happens,
    // but the instruction still requires a valid token account.
    // Use the first member's ATA as a placeholder.
    let winnerWallet: PublicKey;
    if (pod.currentRound === 0) {
      winnerWallet = members[0]; // placeholder — won't receive funds
    } else {
      winnerWallet = rotationOrder[rotationIndex];
    }

    // Derive the vault PDA
    const vaultPda = PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), podPda.toBuffer()],
      program.programId,
    )[0];

    // Look up the USDC mint from the vault account
    let usdcMint: PublicKey;
    try {
      const vaultInfo = await connection.getAccountInfo(vaultPda);
      if (!vaultInfo) {
        log("ERROR", `Vault account not found for pod ${podId.toBase58()}`);
        continue;
      }
      // The mint is at bytes 0-32 of a Token Account's data
      usdcMint = new PublicKey(vaultInfo.data.slice(0, 32));
    } catch (err: any) {
      log("ERROR", `Failed to read vault for pod ${podId.toBase58()}`, {
        error: err.message,
      });
      continue;
    }

    // Derive the winner's Associated Token Account
    const winnerAta = await getAssociatedTokenAddress(usdcMint, winnerWallet);

    try {
      const tx = await program.methods
        .triggerRotation()
        .accounts({
          caller: crankKeypair.publicKey,
          podAccount: podPda,
          vault: vaultPda,
          winnerUsdcAccount: winnerAta,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .signers([crankKeypair])
        .rpc();

      log("INFO", `Rotation triggered for pod ${podId.toBase58()}`, {
        round: pod.currentRound,
        winner: winnerWallet.toBase58(),
        tx,
      });
    } catch (err: any) {
      log("WARN", `Failed to trigger rotation for pod ${podId.toBase58()}`, {
        error: err.message,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Main Entry Point
// ---------------------------------------------------------------------------

async function main() {
  log("INFO", "=== ROSCA Crank Service Starting ===");
  log("INFO", `Cluster: ${CLUSTER}`);
  log("INFO", `RPC: ${RPC_URL}`);
  log("INFO", `Program: ${PROGRAM_ID.toBase58()}`);
  log("INFO", `Poll interval: ${POLL_INTERVAL}ms`);

  // Load crank signer
  const crankKeypair = loadKeypair(KEYPAIR_PATH);
  log("INFO", `Crank signer: ${crankKeypair.publicKey.toBase58()}`);

  // Set up Anchor provider
  const connection = new Connection(RPC_URL, "confirmed");
  const wallet = new Wallet(crankKeypair);
  const provider = new AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });

  // Load the program IDL from the build artifacts
  const idlPath = path.resolve(__dirname, "../target/idl/rosca.json");
  if (!fs.existsSync(idlPath)) {
    log("ERROR", `IDL not found at ${idlPath}. Run 'anchor build' first.`);
    process.exit(1);
  }
  const idl = JSON.parse(fs.readFileSync(idlPath, "utf-8"));
  const program = new Program(idl, provider);

  // Check crank wallet balance
  const balance = await connection.getBalance(crankKeypair.publicKey);
  const solBalance = balance / 1e9;
  log("INFO", `Crank wallet balance: ${solBalance.toFixed(4)} SOL`);
  if (solBalance < 0.01) {
    log(
      "WARN",
      "Crank wallet balance is low! Transactions may fail. Fund it with SOL.",
    );
  }

  log("INFO", "Entering main loop...\n");

  // Main loop
  while (true) {
    try {
      await runCrankCycle(program, crankKeypair, connection);
    } catch (err: any) {
      log("ERROR", "Unexpected error in crank cycle", { error: err.message });
    }

    await sleep(POLL_INTERVAL);
  }
}

// Run
main().catch((err) => {
  log("FATAL", "Crank service crashed", { error: err.message });
  process.exit(1);
});
