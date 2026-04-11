/**
 * Auth routes — wallet-based sign-to-login + admin email/password login.
 */
import { FastifyInstance } from "fastify";
import * as argon2 from "argon2";
import { prisma } from "../../lib/prisma";
import { validate } from "../../middleware";
import { success } from "../../types/api";
import { UserRole } from "../../types/auth";
import { walletVerifySchema, adminLoginSchema } from "../../schemas/auth.schema";
import {
  generateNonce,
  consumeNonce,
  verifyWalletSignature,
} from "../../lib/auth";
import { UnauthorizedError, InvalidCredentialsError, AccountSuspendedError } from "../../errors";

export async function authRoutes(app: FastifyInstance): Promise<void> {
  // -----------------------------------------------------------------------
  // Wallet Authentication (Members)
  // -----------------------------------------------------------------------

  /**
   * GET /auth/nonce
   */
  app.get("/auth/nonce", async (_request, reply) => {
    const nonce = generateNonce();
    return reply.send(success({ nonce }));
  });

  /**
   * POST /auth/verify
   * Verifies wallet signature and returns JWT.
   */
  app.post(
    "/auth/verify",
    { preHandler: [validate({ body: walletVerifySchema })] },
    async (request, reply) => {
      const { wallet, signature, nonce } = (request as any).validatedBody;

      if (!consumeNonce(nonce)) {
        throw new UnauthorizedError("Invalid or expired nonce. Request a new one via GET /auth/nonce");
      }

      if (!verifyWalletSignature(nonce, signature, wallet)) {
        throw new UnauthorizedError("Signature verification failed");
      }

      // Check if member is suspended
      const member = await prisma.member.findUnique({
        where: { wallet },
        select: { isSuspended: true },
      });
      if (member?.isSuspended) {
        throw new AccountSuspendedError();
      }

      const token = app.jwt.sign(
        {
          wallet,
          role: UserRole.MEMBER,
          authType: "wallet",
        },
        { expiresIn: "7d" },
      );

      return reply.send(success({
        token,
        wallet,
        role: UserRole.MEMBER,
        expiresIn: "7d",
      }));
    },
  );

  // -----------------------------------------------------------------------
  // Admin Authentication (Email + Password)
  // -----------------------------------------------------------------------

  /**
   * POST /auth/admin/login
   * Admin login with email + password → JWT with admin role.
   */
  app.post(
    "/auth/admin/login",
    { preHandler: [validate({ body: adminLoginSchema })] },
    async (request, reply) => {
      const { email, password } = (request as any).validatedBody;

      const admin = await prisma.adminUser.findUnique({ where: { email } });
      if (!admin) throw new InvalidCredentialsError();
      if (!admin.isActive) throw new AccountSuspendedError();

      const validPassword = await argon2.verify(admin.passwordHash, password);
      if (!validPassword) throw new InvalidCredentialsError();

      // Update last login
      await prisma.adminUser.update({
        where: { id: admin.id },
        data: {
          lastLoginAt: new Date(),
          lastLoginIp: request.ip,
        },
      });

      const token = app.jwt.sign(
        {
          wallet: admin.email, // admin uses email as identifier
          role: admin.role as UserRole,
          adminId: admin.id,
          email: admin.email,
          authType: "admin",
        },
        { expiresIn: "12h" }, // shorter expiry for admin tokens
      );

      return reply.send(success({
        token,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
        expiresIn: "12h",
      }));
    },
  );
}
