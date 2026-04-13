import { Worker, Job } from "bullmq";
import { Redis } from "ioredis";
import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorProvider, Wallet } from "@coral-xyz/anchor";
import {
  Connection,
  Keypair,
  PublicKey,
} from "@solana/web3.js";
import { getAssociatedTokenAddress, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import * as fs from "fs";
import * as path from "path";
import { config } from "../config";
import { JobName } from "../services/queue";

/**
 * Crank Worker — Handles periodic pod maintenance (slashing & rotation).
 */
export async function setupCrankWorker(connection: Redis) {
    // 1. Initialize Solana connection and program
    const solanaConn = new Connection(config.solana.rpcUrl, "confirmed");
    
    // Load backend authority keypair
    const secretKey = JSON.parse(fs.readFileSync(config.solana.backendKeypairPath, "utf-8"));
    const keypair = Keypair.fromSecretKey(Uint8Array.from(secretKey));
    const wallet = new Wallet(keypair);
    
    const provider = new AnchorProvider(solanaConn, wallet, { commitment: "confirmed" });
    
    // Load IDL
    const idlPath = path.resolve(process.cwd(), "../target/idl/rosca.json");
    if (!fs.existsSync(idlPath)) {
        console.error(`[Worker:Crank] IDL not found at ${idlPath}`);
        return;
    }
    const idl = JSON.parse(fs.readFileSync(idlPath, "utf-8"));
    const program = new Program(idl, provider);

    const worker = new Worker(
        "tasks",
        async (job: Job) => {
            if (job.name === JobName.CRANK_CHECK) {
                console.log("[Worker:Crank] Running pod maintenance cycle...");
                await runCrankCycle(program, keypair, solanaConn);
            }
        },
        { connection }
    );

    worker.on("completed", (job) => {
        console.log(`[Worker:Crank] Job ${job.id} completed`);
    });

    worker.on("failed", (job, err) => {
        console.error(`[Worker:Crank] Job ${job?.id} failed:`, err);
    });

    return worker;
}

/**
 * The core logic inherited and adapted from the standalone crank.
 */
async function runCrankCycle(
    program: Program,
    signer: Keypair,
    connection: Connection
) {
    const now = Math.floor(Date.now() / 1000);
    
    // 1. Fetch all pods
    const allPods = await (program.account as any).podAccount.all();
    
    // 2. Filter expired active pods (Active status is 1)
    const expiredPods = allPods.filter((p: any) => {
        const pod = p.account;
        // In Anchor IDL, enums are represented as objects { active: {} }
        return (
            pod.status && 
            Object.keys(pod.status)[0] === "active" && 
            pod.cycleEndTimestamp.toNumber() <= now
        );
    });

    if (expiredPods.length === 0) {
        console.log(`[Worker:Crank] No expired pods found. (${allPods.length} total)`);
        return;
    }

    console.log(`[Worker:Crank] Processing ${expiredPods.length} expired pods...`);

    for (const podEntry of expiredPods) {
        const podPda = podEntry.publicKey;
        const pod = podEntry.account;
        
        try {
            // A. Slash logic
            await handleSlashing(program, signer, podPda, pod);
            
            // B. Rotation logic
            await handleRotation(program, signer, connection, podPda, pod);
            
        } catch (err) {
            console.error(`[Worker:Crank] Failed to process pod ${podPda.toBase58()}:`, err);
        }
    }
}

async function handleSlashing(program: Program, signer: Keypair, podPda: PublicKey, pod: any) {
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
                program.programId
            )[0];

            try {
                await (program.methods as any).slashMember()
                    .accounts({
                        caller: signer.publicKey,
                        podAccount: podPda,
                        memberAccount: memberPda,
                    })
                    .signers([signer])
                    .rpc();
                console.log(`[Worker:Crank] Slashed member ${memberWallet.toBase58()} in pod ${podPda.toBase58()}`);
            } catch (err) {
                // Silently skip if one slash fails (might already be slashed or other race condition)
            }
        }
    }
}

async function handleRotation(program: Program, signer: Keypair, connection: Connection, podPda: PublicKey, pod: any) {
    // Derive vault
    const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("vault"), podPda.toBuffer()],
        program.programId
    );

    // Get USDC mint from vault
    const vaultInfo = await connection.getAccountInfo(vaultPda);
    if (!vaultInfo) return;
    const usdcMint = new PublicKey(vaultInfo.data.slice(0, 32));

    // Determine winner
    let winnerWallet: PublicKey;
    if (pod.currentRound === 0) {
        winnerWallet = pod.members[0];
    } else {
        winnerWallet = pod.rotationOrder[pod.rotationIndex];
    }

    const winnerAta = await getAssociatedTokenAddress(usdcMint, winnerWallet);

    try {
        await (program.methods as any).triggerRotation()
            .accounts({
                caller: signer.publicKey,
                podAccount: podPda,
                vault: vaultPda,
                winnerUsdcAccount: winnerAta,
                tokenProgram: TOKEN_PROGRAM_ID,
            })
            .signers([signer])
            .rpc();
        console.log(`[Worker:Crank] Triggered rotation for pod ${podPda.toBase58()}`);
    } catch (err) {
        console.error(`[Worker:Crank] Rotation failed for ${podPda.toBase58()}:`, err);
    }
}
