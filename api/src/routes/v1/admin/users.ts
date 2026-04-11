/**
 * Admin User Management Routes.
 * Handles: list members, view details, suspend/unsuspend, KYC override,
 * create admin users, change admin roles, deactivate admins.
 */
import { FastifyInstance } from "fastify";
import * as argon2 from "argon2";
import { prisma } from "../../../lib/prisma";
import { authenticate, requireAdmin, requireSuperAdmin, requireSupport, validate, audit, writeAuditLog } from "../../../middleware";
import { success, paginated } from "../../../types/api";
import { UserRole } from "../../../types/auth";
import {
  createAdminSchema,
  updateAdminRoleSchema,
  suspendUserSchema,
  kycOverrideSchema,
  adminListQuerySchema,
  type AdminListQuery,
} from "../../../schemas/admin.schema";
import { walletParamSchema } from "../../../schemas/member.schema";
import { NotFoundError, ConflictError, ForbiddenError } from "../../../errors";

export async function adminUserRoutes(app: FastifyInstance): Promise<void> {
  // -----------------------------------------------------------------------
  // Member Management
  // -----------------------------------------------------------------------

  /**
   * GET /admin/users
   * List all members with filters and pagination.
   */
  app.get(
    "/admin/users",
    { preHandler: [authenticate, requireSupport, validate({ query: adminListQuerySchema })] },
    async (request, reply) => {
      const q = (request as any).validatedQuery as AdminListQuery;
      const skip = (q.page - 1) * q.limit;

      const where: any = {};
      if (q.search) {
        where.wallet = { contains: q.search, mode: "insensitive" };
      }
      if (q.status === "suspended") where.isSuspended = true;
      if (q.status === "active") where.isSuspended = false;
      if (q.role === "verified") where.kycStatus = "verified";
      if (q.role === "pending") where.kycStatus = "pending";

      const [members, total] = await Promise.all([
        prisma.member.findMany({
          where,
          skip,
          take: q.limit,
          orderBy: { [q.sortBy]: q.sortOrder },
        }),
        prisma.member.count({ where }),
      ]);

      return reply.send(paginated(members, total, q.page, q.limit, (request as any).requestId));
    },
  );

  /**
   * GET /admin/users/:wallet
   * Detailed user profile — combines on-chain and off-chain data.
   */
  app.get(
    "/admin/users/:wallet",
    { preHandler: [authenticate, requireSupport, validate({ params: walletParamSchema })] },
    async (request, reply) => {
      const { wallet } = (request as any).validatedParams;

      const member = await prisma.member.findUnique({ where: { wallet } });
      if (!member) throw new NotFoundError("Member");

      return reply.send(success(member));
    },
  );

  /**
   * PUT /admin/users/:wallet/suspend
   * Suspend a member account.
   */
  app.put(
    "/admin/users/:wallet/suspend",
    {
      preHandler: [
        authenticate,
        requireAdmin,
        validate({ params: walletParamSchema, body: suspendUserSchema }),
        audit("user.suspend"),
      ],
    },
    async (request, reply) => {
      const { wallet } = (request as any).validatedParams;
      const { reason } = (request as any).validatedBody;
      const user = (request as any).user;

      const member = await prisma.member.findUnique({ where: { wallet } });
      if (!member) throw new NotFoundError("Member");

      const updated = await prisma.member.update({
        where: { wallet },
        data: {
          isSuspended: true,
          suspendedAt: new Date(),
          suspendedBy: user.adminId || user.wallet,
          suspendReason: reason,
        },
      });

      await writeAuditLog(request, `member:${wallet}`, { isSuspended: false }, { isSuspended: true, reason });

      return reply.send(success(updated));
    },
  );

  /**
   * PUT /admin/users/:wallet/unsuspend
   * Reactivate a suspended member account.
   */
  app.put(
    "/admin/users/:wallet/unsuspend",
    {
      preHandler: [
        authenticate,
        requireAdmin,
        validate({ params: walletParamSchema }),
        audit("user.unsuspend"),
      ],
    },
    async (request, reply) => {
      const { wallet } = (request as any).validatedParams;

      const member = await prisma.member.findUnique({ where: { wallet } });
      if (!member) throw new NotFoundError("Member");

      const updated = await prisma.member.update({
        where: { wallet },
        data: {
          isSuspended: false,
          suspendedAt: null,
          suspendedBy: null,
          suspendReason: null,
        },
      });

      await writeAuditLog(request, `member:${wallet}`, { isSuspended: true }, { isSuspended: false });

      return reply.send(success(updated));
    },
  );

  /**
   * PUT /admin/users/:wallet/kyc
   * Override a member's KYC status.
   */
  app.put(
    "/admin/users/:wallet/kyc",
    {
      preHandler: [
        authenticate,
        requireAdmin,
        validate({ params: walletParamSchema, body: kycOverrideSchema }),
        audit("user.kyc_override"),
      ],
    },
    async (request, reply) => {
      const { wallet } = (request as any).validatedParams;
      const { kycStatus } = (request as any).validatedBody;

      const member = await prisma.member.findUnique({ where: { wallet } });
      if (!member) throw new NotFoundError("Member");

      const updated = await prisma.member.update({
        where: { wallet },
        data: {
          kycStatus,
          verifiedAt: kycStatus === "verified" ? new Date() : null,
        },
      });

      await writeAuditLog(request, `member:${wallet}`, { kycStatus: member.kycStatus }, { kycStatus });

      return reply.send(success(updated));
    },
  );

  // -----------------------------------------------------------------------
  // Admin User Management (super_admin only)
  // -----------------------------------------------------------------------

  /**
   * GET /admin/users/admins
   * List all admin users.
   */
  app.get(
    "/admin/users/admins",
    { preHandler: [authenticate, requireSuperAdmin] },
    async (request, reply) => {
      const admins = await prisma.adminUser.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      return reply.send(success(admins));
    },
  );

  /**
   * POST /admin/users/admins
   * Create a new admin user.
   */
  app.post(
    "/admin/users/admins",
    {
      preHandler: [
        authenticate,
        requireSuperAdmin,
        validate({ body: createAdminSchema }),
        audit("admin.create"),
      ],
    },
    async (request, reply) => {
      const { email, password, name, role } = (request as any).validatedBody;
      const user = (request as any).user;

      // Check email uniqueness
      const existing = await prisma.adminUser.findUnique({ where: { email } });
      if (existing) throw new ConflictError("An admin with this email already exists");

      const passwordHash = await argon2.hash(password);

      const admin = await prisma.adminUser.create({
        data: {
          email,
          passwordHash,
          name,
          role,
          createdBy: user.adminId,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await writeAuditLog(request, `admin:${admin.id}`, null, { email, name, role });

      return reply.status(201).send(success(admin));
    },
  );

  /**
   * PUT /admin/users/admins/:id/role
   * Change an admin user's role.
   */
  app.put(
    "/admin/users/admins/:id/role",
    {
      preHandler: [
        authenticate,
        requireSuperAdmin,
        validate({ body: updateAdminRoleSchema }),
        audit("admin.role_change"),
      ],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { role } = (request as any).validatedBody;

      const admin = await prisma.adminUser.findUnique({ where: { id } });
      if (!admin) throw new NotFoundError("Admin user");

      // Prevent changing own role
      const user = (request as any).user;
      if (admin.id === user.adminId) {
        throw new ForbiddenError("Cannot change your own role");
      }

      const updated = await prisma.adminUser.update({
        where: { id },
        data: { role },
        select: { id: true, email: true, name: true, role: true },
      });

      await writeAuditLog(request, `admin:${id}`, { role: admin.role }, { role });

      return reply.send(success(updated));
    },
  );

  /**
   * DELETE /admin/users/admins/:id
   * Deactivate an admin user (soft delete).
   */
  app.delete(
    "/admin/users/admins/:id",
    {
      preHandler: [authenticate, requireSuperAdmin, audit("admin.deactivate")],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const user = (request as any).user;

      if (id === user.adminId) {
        throw new ForbiddenError("Cannot deactivate your own account");
      }

      const admin = await prisma.adminUser.findUnique({ where: { id } });
      if (!admin) throw new NotFoundError("Admin user");

      await prisma.adminUser.update({
        where: { id },
        data: { isActive: false },
      });

      await writeAuditLog(request, `admin:${id}`, { isActive: true }, { isActive: false });

      return reply.send(success({ deactivated: true }));
    },
  );
}
