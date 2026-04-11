/**
 * Authentication helpers — nonce management and JWT middleware.
 */
import { randomBytes } from "crypto";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { FastifyRequest, FastifyReply } from "fastify";

// ---------------------------------------------------------------------------
// Nonce store (in-memory with TTL — suitable for single-server VPS)
// ---------------------------------------------------------------------------

interface NonceEntry {
  nonce: string;
  expiresAt: number;
}

const nonceStore = new Map<string, NonceEntry>();
const NONCE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Generate a random nonce for wallet signature authentication.
 */
export function generateNonce(): string {
  const id = randomBytes(16).toString("hex");
  const nonce = `Sign this message to login to ROSCA Protocol:\n\nNonce: ${id}`;
  nonceStore.set(id, {
    nonce,
    expiresAt: Date.now() + NONCE_TTL_MS,
  });
  return nonce;
}

/**
 * Validate and consume a nonce (one-time use).
 */
export function consumeNonce(nonce: string): boolean {
  // Extract the nonce ID from the message
  const match = nonce.match(/Nonce: ([a-f0-9]+)$/);
  if (!match) return false;

  const id = match[1];
  const entry = nonceStore.get(id);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    nonceStore.delete(id);
    return false;
  }
  if (entry.nonce !== nonce) return false;

  nonceStore.delete(id); // consume — can't be reused
  return true;
}

/**
 * Verify an ed25519 signature from a Solana wallet.
 */
export function verifyWalletSignature(
  message: string,
  signature: string,
  walletBase58: string,
): boolean {
  try {
    const messageBytes = new TextEncoder().encode(message);
    const signatureBytes = bs58.decode(signature);
    const publicKeyBytes = bs58.decode(walletBase58);

    return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
  } catch {
    return false;
  }
}

/**
 * Fastify preHandler hook to require JWT authentication.
 * Decorates `request.user` with `{ wallet: string }`.
 */
export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    reply.status(401).send({ error: "Unauthorized", message: "Invalid or missing JWT token" });
  }
}

// Periodically clean expired nonces (every 60s)
setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of nonceStore.entries()) {
    if (now > entry.expiresAt) {
      nonceStore.delete(id);
    }
  }
}, 60_000);
