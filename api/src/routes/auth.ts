/**
 * Auth routes — wallet-based sign-to-login flow.
 *
 * Flow:
 * 1. GET  /auth/nonce   → returns a nonce message to sign
 * 2. POST /auth/verify  → verifies signature, returns JWT
 */
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { generateNonce, consumeNonce, verifyWalletSignature } from "../lib/auth";

const verifyBodySchema = z.object({
  wallet: z.string().min(32).max(44),
  signature: z.string().min(64),
  nonce: z.string().min(10),
});

export async function authRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /auth/nonce
   * Returns a random nonce message for the wallet to sign.
   */
  app.get("/auth/nonce", async (_request, reply) => {
    const nonce = generateNonce();
    return reply.send({ nonce });
  });

  /**
   * POST /auth/verify
   * Verifies the wallet's ed25519 signature and returns a JWT.
   */
  app.post("/auth/verify", async (request, reply) => {
    const parsed = verifyBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Bad Request",
        message: "Invalid request body",
        details: parsed.error.format(),
      });
    }

    const { wallet, signature, nonce } = parsed.data;

    // 1. Validate the nonce is real and hasn't expired
    if (!consumeNonce(nonce)) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "Invalid or expired nonce. Request a new one via GET /auth/nonce",
      });
    }

    // 2. Verify the ed25519 signature
    if (!verifyWalletSignature(nonce, signature, wallet)) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "Signature verification failed",
      });
    }

    // 3. Issue JWT
    const token = app.jwt.sign(
      { wallet },
      { expiresIn: "7d" },
    );

    return reply.send({
      token,
      wallet,
      expiresIn: "7d",
    });
  });
}
