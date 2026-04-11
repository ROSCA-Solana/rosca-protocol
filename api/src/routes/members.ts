/**
 * Member/Profile routes — on-chain data aggregation.
 */
import { FastifyInstance } from "fastify";
import { PublicKey } from "@solana/web3.js";
import { PrismaClient } from "@prisma/client";
import { requireAuth } from "../lib/auth";
import { getProgram, getMemberPda } from "../lib/anchor";

const prisma = new PrismaClient();

export async function memberRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /members/:wallet
   * Public member profile — reputation, pods completed, KYC status.
   */
  app.get("/members/:wallet", async (request, reply) => {
    const { wallet } = request.params as { wallet: string };

    let walletPubkey: PublicKey;
    try {
      walletPubkey = new PublicKey(wallet);
    } catch {
      return reply.status(400).send({ error: "Invalid wallet address" });
    }

    const memberPda = getMemberPda(walletPubkey);
    const program = getProgram() as any;

    let account: any;
    try {
      account = await program.account.memberAccount.fetch(memberPda);
    } catch {
      return reply.status(404).send({ error: "Member not registered on-chain" });
    }

    // Get off-chain KYC details
    const offchain = await prisma.member.findUnique({
      where: { wallet },
      select: { kycStatus: true, verifiedAt: true },
    });

    return reply.send({
      wallet: account.wallet.toBase58(),
      kycVerified: account.kycVerified,
      kycStatus: offchain?.kycStatus || (account.kycVerified ? "verified" : "pending"),
      reputationScore: account.reputationScore,
      contributionCount: account.contributionCount,
      missedCount: account.missedCount,
      podsCompleted: account.podsCompleted,
      createdAt: account.createdAt.toNumber(),
      verifiedAt: offchain?.verifiedAt || null,
    });
  });

  /**
   * GET /members/me
   * Authenticated user's full profile.
   */
  app.get("/members/me", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };

    let walletPubkey: PublicKey;
    try {
      walletPubkey = new PublicKey(user.wallet);
    } catch {
      return reply.status(400).send({ error: "Invalid wallet in token" });
    }

    const memberPda = getMemberPda(walletPubkey);
    const program = getProgram() as any;

    let account: any;
    try {
      account = await program.account.memberAccount.fetch(memberPda);
    } catch {
      return reply.status(404).send({ error: "Member not registered on-chain" });
    }

    const offchain = await prisma.member.findUnique({
      where: { wallet: user.wallet },
    });

    // Count unread notifications
    const unreadCount = await prisma.notification.count({
      where: { wallet: user.wallet, read: false },
    });

    return reply.send({
      wallet: account.wallet.toBase58(),
      kycVerified: account.kycVerified,
      kycStatus: offchain?.kycStatus || (account.kycVerified ? "verified" : "pending"),
      reputationScore: account.reputationScore,
      contributionCount: account.contributionCount,
      missedCount: account.missedCount,
      podsCompleted: account.podsCompleted,
      createdAt: account.createdAt.toNumber(),
      verifiedAt: offchain?.verifiedAt || null,
      unreadNotifications: unreadCount,
    });
  });

  /**
   * GET /members/me/pods
   * List all pods the authenticated user is a member of.
   */
  app.get("/members/me/pods", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };

    const program = getProgram() as any;
    let allPods: any[];
    try {
      allPods = await program.account.podAccount.all();
    } catch (err: any) {
      return reply.status(502).send({ error: "Solana Error", message: "Failed to fetch pods" });
    }

    // Filter to pods that include this wallet
    const myPods = allPods.filter((p: any) =>
      p.account.members.some(
        (m: PublicKey) => m.toBase58() === user.wallet,
      ),
    );

    // Enrich with off-chain metadata
    const podIds = myPods.map((p: any) => p.account.podId.toBase58());
    const offchainMap = new Map<string, any>();
    if (podIds.length > 0) {
      const offchainPods = await prisma.pod.findMany({
        where: { podId: { in: podIds } },
      });
      for (const pod of offchainPods) {
        offchainMap.set(pod.podId, pod);
      }
    }

    const pods = myPods.map((p: any) => {
      const account = p.account;
      const pid = account.podId.toBase58();
      const offchain = offchainMap.get(pid) || {};
      const memberIndex = account.members.findIndex(
        (m: PublicKey) => m.toBase58() === user.wallet,
      );
      const bitmap = account.contributionsBitmap.toNumber();
      const ejBitmap = account.ejectedBitmap.toNumber();

      return {
        address: p.publicKey.toBase58(),
        podId: pid,
        name: offchain.name || null,
        status: Object.keys(account.status)[0],
        currentRound: account.currentRound,
        contributionAmount: account.contributionAmount.toString(),
        memberCount: account.members.length,
        maxMembers: account.maxMembers,
        cycleEndTimestamp: account.cycleEndTimestamp.toNumber(),
        myContributed: memberIndex >= 0 ? !!((bitmap >> memberIndex) & 1) : false,
        myEjected: memberIndex >= 0 ? !!((ejBitmap >> memberIndex) & 1) : false,
      };
    });

    return reply.send({ pods });
  });

  /**
   * GET /leaderboard
   * Top members by reputation score.
   */
  app.get("/leaderboard", async (request, reply) => {
    const query = request.query as { limit?: string };
    const limit = Math.min(parseInt(query.limit || "25", 10), 100);

    const program = getProgram() as any;
    let allMembers: any[];
    try {
      allMembers = await program.account.memberAccount.all();
    } catch (err: any) {
      return reply.status(502).send({ error: "Solana Error", message: "Failed to fetch members" });
    }

    // Sort by reputation (desc), then by contribution count (desc)
    const sorted = allMembers
      .map((m: any) => ({
        wallet: m.account.wallet.toBase58(),
        reputationScore: m.account.reputationScore,
        contributionCount: m.account.contributionCount,
        podsCompleted: m.account.podsCompleted,
        kycVerified: m.account.kycVerified,
      }))
      .sort((a: any, b: any) => {
        if (b.reputationScore !== a.reputationScore) {
          return b.reputationScore - a.reputationScore;
        }
        return b.contributionCount - a.contributionCount;
      })
      .slice(0, limit);

    return reply.send({ leaderboard: sorted, total: allMembers.length });
  });
}
