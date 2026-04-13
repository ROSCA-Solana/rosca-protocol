import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("🚀 Starting ROSCA Bootstrap (v2)...");

  // Fallback for missing environment variables
  if (!process.env.ANCHOR_PROVIDER_URL) process.env.ANCHOR_PROVIDER_URL = "http://127.0.0.1:8899";
  if (!process.env.ANCHOR_WALLET) process.env.ANCHOR_WALLET = "/home/techytro/.config/solana/id.json";

  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const idlPath = path.resolve(__dirname, "../target/idl/rosca.json");
  const idl = JSON.parse(fs.readFileSync(idlPath, "utf-8"));
  const program = new Program(idl, provider);

  const treasury = Keypair.generate().publicKey; // Mock treasury for demo

  // 1. Setup Members
  const members = [
    { name: "Alpha", keypair: Keypair.generate() },
    { name: "Bravo", keypair: Keypair.generate() },
  ];

  for (const m of members) {
    console.log(`👤 Registering ${m.name}...`);
    const airdrop = await provider.connection.requestAirdrop(m.keypair.publicKey, 2 * LAMPORTS_PER_SOL);
    const latest = await provider.connection.getLatestBlockhash();
    await provider.connection.confirmTransaction({ ...latest, signature: airdrop });

    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from("member"), m.keypair.publicKey.toBuffer()],
      program.programId
    );

    try {
      await (program.methods as any).registerMember()
        .accounts({
          user: m.keypair.publicKey,
          memberAccount: pda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([m.keypair])
        .rpc();
      console.log(`✅ ${m.name} Registered.`);
    } catch (e: any) { console.log(`⚠️ ${m.name} skip:`, e.message); }
  }

  // 2. Register CURRENT WALLET as member (needed to create pod)
  console.log("👤 Registering Developer Wallet...");
  const [devMemberPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("member"), provider.wallet.publicKey.toBuffer()],
    program.programId
  );
  try {
    await (program.methods as any).registerMember()
      .accounts({
        user: provider.wallet.publicKey,
        memberAccount: devMemberPda,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
  } catch (e) { console.log("⚠️ Dev Wallet skip"); }

  // 3. Create Pod
  const podId = Keypair.generate().publicKey;
  const [podPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("pod"), podId.toBuffer()],
    program.programId
  );

  console.log("📦 Creating 'Alpha Builders'...");
  try {
    await (program.methods as any).createPod(
      podId,
      "Alpha Builders",
      new anchor.BN(1000000), // 1 USDC (using mock 6 decimals)
      7, 12, false, true, { sequential: {} }, null
    )
    .accounts({
      creator: provider.wallet.publicKey,
      podAccount: podPda,
      memberAccount: devMemberPda,
      protocolTreasury: treasury,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .rpc();
    console.log("✨ Demo Pod Online:", podPda.toString());
  } catch (e: any) { console.error("❌ Pod Fail:", e.message); }

  console.log("\n🏁 Demo Environment Ready!\n");
}

main().catch(console.error);
