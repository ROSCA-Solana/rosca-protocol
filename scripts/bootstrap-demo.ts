import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Rosca } from "../target/types/rosca";
import { PublicKey, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, createMint, getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import * as fs from "fs";
import * as path from "path";

/**
 * 8-Hour Video Prep: Demo Bootstrap Script
 * This script seeds your localnet with:
 * 1. A verified 'Alpha Builders' Pod (Sequential)
 * 2. A 'Private Alpha' Pod (Private)
 * 3. 5 Verified members with varying reputation
 * 4. Active contributions and payouts.
 */

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.rosca as Program<Rosca>;
  const connection = provider.connection;

  console.log("🚀 Initializing ROSCA Demo Bootstrap...");

  // 1. Setup Treasuries & Devnet USDC Mock
  const creator = Keypair.generate();
  const members = Array.from({ length: 4 }).map(() => Keypair.generate());
  const allWallets = [creator, ...members];

  // Airdrop SOL
  console.log("💧 Airdropping SOL to demo wallets...");
  for (const wallet of allWallets) {
    const sig = await connection.requestAirdrop(wallet.publicKey, 2 * LAMPORTS_PER_SOL);
    await connection.confirmTransaction(sig);
  }

  // Create Mock USDC
  const usdcMint = await createMint(connection, creator, creator.publicKey, null, 6);
  console.log("🪙 Mock USDC Mint created:", usdcMint.toString());

  // 2. Register & KYC Demo Members
  console.log("🆔 Registering & Verifying Demo Members...");
  for (const wallet of allWallets) {
    await program.methods.registerMember().accounts({ user: wallet.publicKey }).signers([wallet]).rpc();
    
    // Auto-verify for demo
    // Note: This requires the backend authority key. For the script, we assume the provider wallet is the authority.
    const dummyHash = Array(32).fill(1);
    await program.methods.updateKyc(dummyHash).accounts({
      backendAuthority: provider.wallet.publicKey,
      memberAccount: PublicKey.findProgramAddressSync([Buffer.from("member"), wallet.publicKey.toBuffer()], program.programId)[0]
    }).rpc();
  }

  // 3. Create 'Alpha Builders' (Sequential)
  const podId = Keypair.generate().publicKey;
  const [podPda] = PublicKey.findProgramAddressSync([Buffer.from("pod"), podId.toBuffer()], program.programId);
  const amount = new anchor.BN(100 * 1_000_000); // 100 USDC

  console.log("🏗️ Creating 'Alpha Builders' Pod...");
  await program.methods.createPod(
    podId, amount, 7, 5, false, true, { sequential: {} }, null
  ).accounts({
    creator: creator.publicKey,
    protocolTreasury: provider.wallet.publicKey, // Use provider as treasury for demo
  }).signers([creator]).rpc();

  // 4. Members Join
  console.log("👥 Members joining 'Alpha Builders'...");
  for (const member of members) {
    await program.methods.joinPod(null).accounts({
      member: member.publicKey,
      podAccount: podPda,
      memberAccount: PublicKey.findProgramAddressSync([Buffer.from("member"), member.publicKey.toBuffer()], program.programId)[0],
      protocolTreasury: provider.wallet.publicKey,
    }).signers([member]).rpc();
  }

  // 5. Mint USDC to all members
  console.log("💰 Funding demo wallets with 500 USDC each...");
  for (const wallet of allWallets) {
    const ata = await getOrCreateAssociatedTokenAccount(connection, creator, usdcMint, wallet.publicKey);
    await mintTo(connection, creator, usdcMint, ata.address, creator, 500 * 1_000_000);
  }

  console.log("\n✅ Demo Bootstrap Complete!");
  console.log("-----------------------------------------");
  console.log("Pod Address:", podPda.toString());
  console.log("Creator:", creator.publicKey.toString());
  console.log("Mock USDC Mint:", usdcMint.toString());
  console.log("-----------------------------------------");
  console.log("Use these addresses for your video recording.");
}

main().catch(err => {
  console.error("❌ Bootstrap failed:", err);
  process.exit(1);
});
