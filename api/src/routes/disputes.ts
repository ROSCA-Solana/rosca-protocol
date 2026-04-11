/**
 * Dispute routes — off-chain dispute management for pods.
 */
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { PublicKey } from "@solana/web3.js";
import { requireAuth } from "../lib/auth";
import { getProgram, getPodPda } from "../lib/anchor";

const prisma = new PrismaClient();

const createDisputeSchema = z.object({
  podId: z.string().min(32),
  reason: z.string().min(10).max(1000),
});

export async function disputeRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /disputes
   * Raise a dispute on a pod. Only pod members can raise disputes.
   */
  app.post("/disputes", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };

    const parsed = createDisputeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Bad Request", details: parsed.error.format() });
    }

    // Verify the user is a member of this pod
    let podPubkey: PublicKey;
    try {
      podPubkey = new PublicKey(parsed.data.podId);
    } catch {
      return reply.status(400).send({ error: "Invalid pod ID" });
    }

    const podPda = getPodPda(podPubkey);
    const program = getProgram() as any;

    let podAccount: any;
    try {
      podAccount = await program.account.podAccount.fetch(podPda);
    } catch {
      return reply.status(404).send({ error: "Pod not found on-chain" });
    }

    const isMember = podAccount.members.some(
      (m: PublicKey) => m.toBase58() === user.wallet,
    );
    if (!isMember) {
      return reply.status(403).send({
        error: "Forbidden",
        message: "Only pod members can raise disputes",
      });
    }

    // Check for existing open dispute from this user
    const existing = await prisma.dispute.findFirst({
      where: {
        podId: parsed.data.podId,
        raisedBy: user.wallet,
        status: "open",
      },
    });

    if (existing) {
      return reply.status(409).send({
        error: "Conflict",
        message: "You already have an open dispute for this pod",
      });
    }

    const dispute = await prisma.dispute.create({
      data: {
        podId: parsed.data.podId,
        raisedBy: user.wallet,
        reason: parsed.data.reason,
      },
    });

    return reply.status(201).send({ dispute });
  });

  /**
   * GET /disputes/:podId
   * List all disputes for a pod.
   */
  app.get("/disputes/:podId", { preHandler: [requireAuth] }, async (request, reply) => {
    const { podId } = request.params as { podId: string };

    const disputes = await prisma.dispute.findMany({
      where: { podId },
      orderBy: { createdAt: "desc" },
    });

    return reply.send({ disputes });
  });
}
