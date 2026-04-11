/**
 * Pod routes — on-chain data aggregation + off-chain metadata.
 */
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { PublicKey } from "@solana/web3.js";
import { requireAuth } from "../lib/auth";
import { getProgram, getPodPda } from "../lib/anchor";

const prisma = new PrismaClient();

const metadataSchema = z.object({
  name: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
});

export async function podRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /pods
   * List pods with optional filters. Merges on-chain + off-chain data.
   */
  app.get("/pods", async (request, reply) => {
    const query = request.query as {
      status?: string;
      creator?: string;
      search?: string;
      limit?: string;
      offset?: string;
    };

    const limit = Math.min(parseInt(query.limit || "20", 10), 100);
    const offset = parseInt(query.offset || "0", 10);

    // Fetch on-chain pods
    const program = getProgram() as any;
    let onchainPods: any[];
    try {
      onchainPods = await program.account.podAccount.all();
    } catch (err: any) {
      app.log.error(err, "Failed to fetch on-chain pods");
      return reply.status(502).send({ error: "Solana Error", message: "Failed to fetch on-chain data" });
    }

    // Optionally filter by status
    let filtered = onchainPods;
    if (query.status) {
      filtered = filtered.filter((p: any) => {
        const status = Object.keys(p.account.status)[0];
        return status === query.status;
      });
    }
    if (query.creator) {
      filtered = filtered.filter(
        (p: any) => p.account.creator.toBase58() === query.creator,
      );
    }

    // Fetch off-chain metadata for matching pods
    const podIds = filtered.map((p: any) => p.account.podId.toBase58());
    const offchainMap = new Map<string, any>();
    if (podIds.length > 0) {
      const offchainPods = await prisma.pod.findMany({
        where: { podId: { in: podIds } },
      });
      for (const pod of offchainPods) {
        offchainMap.set(pod.podId, pod);
      }
    }

    // Search in off-chain names/descriptions
    if (query.search) {
      const searchLower = query.search.toLowerCase();
      filtered = filtered.filter((p: any) => {
        const pid = p.account.podId.toBase58();
        const offchain = offchainMap.get(pid);
        if (!offchain) return false;
        return (
          (offchain.name && offchain.name.toLowerCase().includes(searchLower)) ||
          (offchain.description && offchain.description.toLowerCase().includes(searchLower))
        );
      });
    }

    // Paginate and format response
    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    const pods = paginated.map((p: any) => {
      const account = p.account;
      const pid = account.podId.toBase58();
      const offchain = offchainMap.get(pid) || {};
      return {
        address: p.publicKey.toBase58(),
        podId: pid,
        creator: account.creator.toBase58(),
        isPrivate: account.isPrivate,
        status: Object.keys(account.status)[0],
        memberCount: account.members.length,
        maxMembers: account.maxMembers,
        contributionAmount: account.contributionAmount.toString(),
        cycleDurationDays: account.cycleDurationDays,
        currentRound: account.currentRound,
        cycleEndTimestamp: account.cycleEndTimestamp.toNumber(),
        // Off-chain metadata
        name: offchain.name || null,
        description: offchain.description || null,
        avatarUrl: offchain.avatarUrl || null,
        tags: offchain.tags || [],
      };
    });

    return reply.send({ pods, total, limit, offset });
  });

  /**
   * GET /pods/:podId
   * Detailed pod info — full on-chain state + off-chain metadata.
   */
  app.get("/pods/:podId", async (request, reply) => {
    const { podId } = request.params as { podId: string };

    let podPubkey: PublicKey;
    try {
      podPubkey = new PublicKey(podId);
    } catch {
      return reply.status(400).send({ error: "Invalid pod ID" });
    }

    const podPda = getPodPda(podPubkey);
    const program = getProgram() as any;

    let account: any;
    try {
      account = await program.account.podAccount.fetch(podPda);
    } catch {
      return reply.status(404).send({ error: "Pod not found on-chain" });
    }

    const offchain = await prisma.pod.findUnique({
      where: { podId },
    });

    return reply.send({
      address: podPda.toBase58(),
      podId,
      creator: account.creator.toBase58(),
      isPrivate: account.isPrivate,
      yieldEnabled: account.yieldEnabled,
      rotationType: Object.keys(account.rotationType)[0],
      status: Object.keys(account.status)[0],
      members: account.members.map((m: PublicKey) => m.toBase58()),
      rotationOrder: account.rotationOrder.map((m: PublicKey) => m.toBase58()),
      contributionAmount: account.contributionAmount.toString(),
      cycleDurationDays: account.cycleDurationDays,
      currentRound: account.currentRound,
      rotationIndex: account.rotationIndex,
      cycleEndTimestamp: account.cycleEndTimestamp.toNumber(),
      totalDeposited: account.totalDeposited.toString(),
      securityDepositPool: account.securityDepositPool.toString(),
      yieldEarned: account.yieldEarned.toString(),
      treasuryBalance: account.treasuryBalance.toString(),
      maxMembers: account.maxMembers,
      contributionsThisRound: account.contributionsThisRound,
      contributionsBitmap: account.contributionsBitmap.toString(),
      ejectedBitmap: account.ejectedBitmap.toString(),
      claimsBitmap: account.claimsBitmap.toString(),
      // Off-chain
      name: offchain?.name || null,
      description: offchain?.description || null,
      avatarUrl: offchain?.avatarUrl || null,
      tags: offchain?.tags || [],
      inviteCode: offchain?.inviteCode || null,
    });
  });

  /**
   * POST /pods/:podId/metadata
   * Update off-chain metadata. Only the pod creator can do this.
   */
  app.post("/pods/:podId/metadata", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };
    const { podId } = request.params as { podId: string };

    const parsed = metadataSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Bad Request", details: parsed.error.format() });
    }

    // Verify caller is the pod creator on-chain
    let podPubkey: PublicKey;
    try {
      podPubkey = new PublicKey(podId);
    } catch {
      return reply.status(400).send({ error: "Invalid pod ID" });
    }

    const podPda = getPodPda(podPubkey);
    const program = getProgram() as any;

    let account: any;
    try {
      account = await program.account.podAccount.fetch(podPda);
    } catch {
      return reply.status(404).send({ error: "Pod not found on-chain" });
    }

    if (account.creator.toBase58() !== user.wallet) {
      return reply.status(403).send({ error: "Forbidden", message: "Only the pod creator can update metadata" });
    }

    // Upsert off-chain metadata
    const updated = await prisma.pod.upsert({
      where: { podId },
      create: {
        podId,
        onchainAddress: podPda.toBase58(),
        creatorWallet: user.wallet,
        ...(parsed.data.name && { name: parsed.data.name }),
        ...(parsed.data.description && { description: parsed.data.description }),
        ...(parsed.data.avatarUrl && { avatarUrl: parsed.data.avatarUrl }),
        ...(parsed.data.tags && { tags: parsed.data.tags }),
      },
      update: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.description !== undefined && { description: parsed.data.description }),
        ...(parsed.data.avatarUrl !== undefined && { avatarUrl: parsed.data.avatarUrl }),
        ...(parsed.data.tags !== undefined && { tags: parsed.data.tags }),
      },
    });

    return reply.send({ success: true, pod: updated });
  });

  /**
   * GET /pods/:podId/members
   * List pod members with on-chain reputation and contribution status.
   */
  app.get("/pods/:podId/members", async (request, reply) => {
    const { podId } = request.params as { podId: string };

    let podPubkey: PublicKey;
    try {
      podPubkey = new PublicKey(podId);
    } catch {
      return reply.status(400).send({ error: "Invalid pod ID" });
    }

    const podPda = getPodPda(podPubkey);
    const program = getProgram() as any;

    let podAccount: any;
    try {
      podAccount = await program.account.podAccount.fetch(podPda);
    } catch {
      return reply.status(404).send({ error: "Pod not found" });
    }

    const members = podAccount.members as PublicKey[];
    const bitmap = podAccount.contributionsBitmap.toNumber();
    const ejectedBitmap = podAccount.ejectedBitmap.toNumber();

    const memberDetails = await Promise.all(
      members.map(async (wallet: PublicKey, index: number) => {
        const walletStr = wallet.toBase58();
        const memberPda = PublicKey.findProgramAddressSync(
          [Buffer.from("member"), wallet.toBuffer()],
          program.programId,
        )[0];

        let memberAccount: any = null;
        try {
          memberAccount = await program.account.memberAccount.fetch(memberPda);
        } catch {
          // Member account may not exist (shouldn't happen, but handle gracefully)
        }

        return {
          wallet: walletStr,
          index,
          contributedThisRound: !!((bitmap >> index) & 1),
          isEjected: !!((ejectedBitmap >> index) & 1),
          reputationScore: memberAccount?.reputationScore ?? 0,
          contributionCount: memberAccount?.contributionCount ?? 0,
          missedCount: memberAccount?.missedCount ?? 0,
          kycVerified: memberAccount?.kycVerified ?? false,
        };
      }),
    );

    return reply.send({ members: memberDetails });
  });
}
