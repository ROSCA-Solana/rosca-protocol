/**
 * Authentication middleware — verifies JWT and attaches typed user to request.
 */
import { FastifyRequest, FastifyReply } from "fastify";
import { AuthenticatedUser, UserRole } from "../types/auth";
import { UnauthorizedError, InvalidTokenError, AccountSuspendedError } from "../errors";
import { prisma } from "../lib/prisma";

/**
 * Require a valid JWT token. Attaches `request.user` with typed payload.
 * Works for both wallet-based (member) and admin (email/password) JWTs.
 */
export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    const decoded = await request.jwtVerify<AuthenticatedUser>();
    (request as any).user = decoded;

    // Check if member is suspended (wallet auth only)
    if (decoded.authType === "wallet") {
      const member = await prisma.member.findUnique({
        where: { wallet: decoded.wallet },
        select: { isSuspended: true },
      });
      if (member?.isSuspended) {
        throw new AccountSuspendedError();
      }
    }

    // Check if admin is still active (admin auth only)
    if (decoded.authType === "admin" && decoded.adminId) {
      const admin = await prisma.adminUser.findUnique({
        where: { id: decoded.adminId },
        select: { isActive: true },
      });
      if (!admin?.isActive) {
        throw new UnauthorizedError("Admin account has been deactivated");
      }
    }
  } catch (err) {
    if (err instanceof AccountSuspendedError || err instanceof UnauthorizedError) {
      throw err;
    }
    throw new InvalidTokenError();
  }
}

/**
 * Optional authentication — does not fail if no token is present,
 * but still verifies and attaches user if token exists.
 */
export async function optionalAuth(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  try {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const decoded = await request.jwtVerify<AuthenticatedUser>();
      (request as any).user = decoded;
    }
  } catch {
    // Silently ignore invalid tokens for optional auth
    (request as any).user = null;
  }
}
