import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Rosca } from "../target/types/rosca";
import {
  PublicKey,
  Keypair,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
} from "@solana/spl-token";
import { expect } from "chai";

import * as fs from "fs";
import * as path from "path";

describe("rosca", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.rosca as Program<Rosca>;
  const connection = provider.connection;

  // --- Constants & Test Accounts ---
  const TREASURY_PUBKEY = new PublicKey(
    "FeeN33wmSuNCZAtMrHce9Hx3qdbQQDop5WMPZhreyr4S",
  );

  // Load the backend authority keypair from the generated key file
  const backendKeyPath = path.resolve(__dirname, "../keys/backend-authority.json");
  const backendKeyData = JSON.parse(fs.readFileSync(backendKeyPath, "utf-8"));
  const BACKEND_AUTHORITY = Keypair.fromSecretKey(Uint8Array.from(backendKeyData));

  const creator = Keypair.generate();
  const member2 = Keypair.generate();
  const member3 = Keypair.generate();

  let usdcMint: PublicKey;
  let creatorUsdcAccount: PublicKey;
  let member2UsdcAccount: PublicKey;
  let member3UsdcAccount: PublicKey;

  // --- PDA Helpers ---
  const getMemberPda = (wallet: PublicKey) => {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("member"), wallet.toBuffer()],
      program.programId,
    )[0];
  };

  const getPodPda = (podId: PublicKey) => {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("pod"), podId.toBuffer()],
      program.programId,
    )[0];
  };

  const getVaultPda = (podPda: PublicKey) => {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), podPda.toBuffer()],
      program.programId,
    )[0];
  };

  // --- KYC Helper ---
  const verifyKyc = async (wallet: PublicKey) => {
    const dummyHash = Array(32).fill(1);
    await program.methods
      .updateKyc(dummyHash)
      .accounts({
        backendAuthority: BACKEND_AUTHORITY.publicKey,
        memberAccount: getMemberPda(wallet),
      })
      .signers([BACKEND_AUTHORITY])
      .rpc();
  };

  // --- Setup ---
  before(async () => {
    const airdrops = [creator, member2, member3, BACKEND_AUTHORITY].map(
      async (kp) => {
        const sig = await connection.requestAirdrop(
          kp.publicKey,
          2 * LAMPORTS_PER_SOL,
        );
        const { blockhash, lastValidBlockHeight } =
          await connection.getLatestBlockhash();
        await connection.confirmTransaction({
          signature: sig,
          blockhash,
          lastValidBlockHeight,
        });
      },
    );
    await Promise.all(airdrops);

    usdcMint = await createMint(
      connection,
      creator,
      creator.publicKey,
      null,
      6,
    );

    creatorUsdcAccount = (
      await getOrCreateAssociatedTokenAccount(
        connection,
        creator,
        usdcMint,
        creator.publicKey,
      )
    ).address;
    member2UsdcAccount = (
      await getOrCreateAssociatedTokenAccount(
        connection,
        member2,
        usdcMint,
        member2.publicKey,
      )
    ).address;
    member3UsdcAccount = (
      await getOrCreateAssociatedTokenAccount(
        connection,
        member3,
        usdcMint,
        member3.publicKey,
      )
    ).address;

    const amount = BigInt(1000 * 1_000_000);
    await mintTo(connection, creator, usdcMint, creatorUsdcAccount, creator, amount);
    await mintTo(connection, creator, usdcMint, member2UsdcAccount, creator, amount);
    await mintTo(connection, creator, usdcMint, member3UsdcAccount, creator, amount);
  });

  // --- TEST CASES ---

  it("Registers a member and verifies KYC", async () => {
    await program.methods
      .registerMember()
      .accounts({ user: creator.publicKey })
      .signers([creator])
      .rpc();

    const memberPda = getMemberPda(creator.publicKey);
    let memberAcc = await program.account.memberAccount.fetch(memberPda);
    expect(memberAcc.wallet.toBase58()).to.equal(creator.publicKey.toBase58());
    expect(memberAcc.kycVerified).to.be.false;

    await verifyKyc(creator.publicKey);

    memberAcc = await program.account.memberAccount.fetch(memberPda);
    expect(memberAcc.kycVerified).to.be.true;
    console.log("KYC verified for creator:", creator.publicKey.toBase58());
  });

  it("Completes a full pod cycle (Round 0 & Round 1)", async () => {
    const podId = Keypair.generate().publicKey;
    const podPda = getPodPda(podId);
    const vault = getVaultPda(podPda);

    // 1. Create Pod (creator already registered + KYC'd)
    const amount = new anchor.BN(10 * 1_000_000);
    await program.methods
      .createPod(podId, amount, 7, 3, false, false, { sequential: {} }, null)
      .accounts({
        creator: creator.publicKey,
        protocolTreasury: TREASURY_PUBKEY,
      })
      .signers([creator])
      .rpc();

    // 2. Register, KYC, and Join for member2 and member3
    for (const m of [member2, member3]) {
      await program.methods
        .registerMember()
        .accounts({ user: m.publicKey })
        .signers([m])
        .rpc();

      await verifyKyc(m.publicKey);

      await program.methods
        .joinPod(null)
        .accounts({
          member: m.publicKey,
          podAccount: podPda,
          memberAccount: getMemberPda(m.publicKey),
          protocolTreasury: TREASURY_PUBKEY,
          creatorApproval: null,
        })
        .signers([m])
        .rpc();
    }

    // 3. Start Pod
    await program.methods
      .startPod()
      .accounts({
        creator: creator.publicKey,
        podAccount: podPda,
        usdcMint: usdcMint,
        vault: vault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([creator])
      .rpc();

    // 4. Round 0: All contribute (security deposit)
    for (const m of [creator, member2, member3]) {
      const mUsdc =
        m === creator
          ? creatorUsdcAccount
          : m === member2
            ? member2UsdcAccount
            : member3UsdcAccount;
      await program.methods
        .contribute()
        .accounts({
          member: m.publicKey,
          podAccount: podPda,
          memberAccount: getMemberPda(m.publicKey),
          memberUsdcAccount: mUsdc,
          vault: vault,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .signers([m])
        .rpc();
    }

    // 5. Trigger Rotation (Round 0 -> 1) — no payout
    await program.methods
      .triggerRotation()
      .accounts({
        caller: creator.publicKey,
        podAccount: podPda,
        vault: vault,
        winnerUsdcAccount: creatorUsdcAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([creator])
      .rpc();

    let podAcc = await program.account.podAccount.fetch(podPda);
    expect(podAcc.currentRound).to.equal(1);
    expect(podAcc.securityDepositPool.toNumber()).to.equal(30 * 1_000_000);

    // 6. Round 1: All contribute
    for (const m of [creator, member2, member3]) {
      const mUsdc =
        m === creator
          ? creatorUsdcAccount
          : m === member2
            ? member2UsdcAccount
            : member3UsdcAccount;
      await program.methods
        .contribute()
        .accounts({
          member: m.publicKey,
          podAccount: podPda,
          memberAccount: getMemberPda(m.publicKey),
          memberUsdcAccount: mUsdc,
          vault: vault,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .signers([m])
        .rpc();
    }

    // 7. Trigger Rotation (Round 1 -> 2) — creator gets payout
    const balanceBeforeRes = await connection.getTokenAccountBalance(creatorUsdcAccount);
    const balanceBefore = balanceBeforeRes.value.uiAmount ?? 0;

    await program.methods
      .triggerRotation()
      .accounts({
        caller: creator.publicKey,
        podAccount: podPda,
        vault: vault,
        winnerUsdcAccount: creatorUsdcAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([creator])
      .rpc();

    const balanceAfterRes = await connection.getTokenAccountBalance(creatorUsdcAccount);
    const balanceAfter = balanceAfterRes.value.uiAmount ?? 0;
    expect(balanceAfter - balanceBefore).to.be.closeTo(30, 0.001);
  });

  it("Enforces Private Pod co-signing", async () => {
    const podId = Keypair.generate().publicKey;
    const podPda = getPodPda(podId);

    // Create Private Pod (creator already registered + KYC'd)
    await program.methods
      .createPod(
        podId,
        new anchor.BN(10 * 1_000_000),
        7,
        3,
        true,
        false,
        { sequential: {} },
        null,
      )
      .accounts({
        creator: creator.publicKey,
        protocolTreasury: TREASURY_PUBKEY,
      })
      .signers([creator])
      .rpc();

    // Join without creator co-sign (should fail)
    try {
      await program.methods
        .joinPod(null)
        .accounts({
          member: member2.publicKey,
          podAccount: podPda,
          memberAccount: getMemberPda(member2.publicKey),
          protocolTreasury: TREASURY_PUBKEY,
          creatorApproval: null,
        })
        .signers([member2])
        .rpc();
      expect.fail("Should have failed without creator co-sign");
    } catch (e) {
      // Success — expected failure
    }

    // Join with creator co-sign
    await program.methods
      .joinPod(null)
      .accounts({
        member: member2.publicKey,
        podAccount: podPda,
        memberAccount: getMemberPda(member2.publicKey),
        protocolTreasury: TREASURY_PUBKEY,
        creatorApproval: creator.publicKey,
      })
      .signers([member2, creator])
      .rpc();

    let podAcc = await program.account.podAccount.fetch(podPda);
    expect(podAcc.members).to.have.lengthOf(2);
  });
});
