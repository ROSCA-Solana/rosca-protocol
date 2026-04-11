/**
 * KYC routes — Smile Identity integration for identity verification.
 *
 * Endpoints:
 *   POST /kyc/initiate  — start verification (requires JWT)
 *   POST /kyc/webhook   — Smile Identity callback (HMAC-verified)
 *   GET  /kyc/status    — check KYC status (requires JWT)
 */
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { requireAuth } from "../lib/auth";
import { KycService } from "../services/kyc";

const prisma = new PrismaClient();

const initiateSchema = z.object({
  idType: z.string().optional().default("NATIONAL_ID"),
  country: z.string().optional().default("NG"),
});

export async function kycRoutes(app: FastifyInstance): Promise<void> {
  const kycService = new KycService();

  /**
   * POST /kyc/initiate
   * Starts KYC verification with Smile Identity.
   */
  app.post("/kyc/initiate", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };

    const parsed = initiateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Bad Request", details: parsed.error.format() });
    }

    // Check if already verified
    const existing = await prisma.member.findUnique({ where: { wallet: user.wallet } });
    if (existing?.kycStatus === "verified") {
      return reply.status(409).send({
        error: "Already Verified",
        message: "This wallet is already KYC verified",
      });
    }

    try {
      const result = await kycService.initiateVerification(
        user.wallet,
        parsed.data.idType,
        parsed.data.country,
      );

      // Upsert member record
      await prisma.member.upsert({
        where: { wallet: user.wallet },
        create: {
          wallet: user.wallet,
          kycStatus: "processing",
          kycSessionId: result.sessionId,
          kycJobId: result.jobId,
        },
        update: {
          kycStatus: "processing",
          kycSessionId: result.sessionId,
          kycJobId: result.jobId,
        },
      });

      return reply.send({
        status: "processing",
        sessionUrl: result.sessionUrl,
        sessionId: result.sessionId,
      });
    } catch (err: any) {
      app.log.error(err, "KYC initiation failed");
      return reply.status(500).send({
        error: "KYC Error",
        message: err.message || "Failed to initiate KYC verification",
      });
    }
  });

  /**
   * POST /kyc/webhook
   * Receives Smile Identity verification result callback.
   * Validates HMAC signature, then calls update_kyc on-chain.
   */
  app.post("/kyc/webhook", async (request, reply) => {
    try {
      const payload = request.body as any;
      await kycService.processWebhook(payload);
      return reply.send({ received: true });
    } catch (err: any) {
      app.log.error(err, "KYC webhook processing failed");
      return reply.status(500).send({ error: "Webhook Error", message: err.message });
    }
  });

  /**
   * GET /kyc/status
   * Returns the KYC status for the authenticated wallet.
   */
  app.get("/kyc/status", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };

    const member = await prisma.member.findUnique({
      where: { wallet: user.wallet },
      select: {
        kycStatus: true,
        verifiedAt: true,
        createdAt: true,
      },
    });

    if (!member) {
      return reply.send({ kycStatus: "not_registered", verifiedAt: null });
    }

    return reply.send({
      kycStatus: member.kycStatus,
      verifiedAt: member.verifiedAt,
      registeredAt: member.createdAt,
    });
  });
}
