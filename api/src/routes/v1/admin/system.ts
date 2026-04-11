/**
 * Admin System Routes.
 * Extended health, audit logs.
 */
import { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma";
import { getConnection } from "../../../lib/anchor";
import { authenticate, requireAdmin, requireSuperAdmin, validate } from "../../../middleware";
import { success, paginated } from "../../../types/api";
import { auditLogQuerySchema, type AuditLogQuery } from "../../../schemas/admin.schema";
import { config } from "../../../config";

export async function adminSystemRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /admin/system/health
   * Extended health check — DB, Solana, Socket.io status.
   */
  app.get(
    "/admin/system/health",
    { preHandler: [authenticate, requireAdmin] },
    async (request, reply) => {
      // DB check
      let dbStatus = "ok";
      try {
        await prisma.$queryRaw`SELECT 1`;
      } catch {
        dbStatus = "error";
      }

      // Solana check
      let solanaStatus = "ok";
      let solanaSlot = 0;
      try {
        const connection = getConnection();
        solanaSlot = await connection.getSlot();
      } catch {
        solanaStatus = "error";
      }

      return reply.send(success({
        status: dbStatus === "ok" && solanaStatus === "ok" ? "healthy" : "degraded",
        services: {
          database: dbStatus,
          solana: { status: solanaStatus, currentSlot: solanaSlot },
          kycMode: config.kyc.isConfigured ? "live" : "stub",
        },
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        timestamp: new Date().toISOString(),
      }));
    },
  );

  /**
   * GET /admin/system/audit-logs
   * Full audit trail with filters.
   */
  app.get(
    "/admin/system/audit-logs",
    { preHandler: [authenticate, requireSuperAdmin, validate({ query: auditLogQuerySchema })] },
    async (request, reply) => {
      const q = (request as any).validatedQuery as AuditLogQuery;
      const skip = (q.page - 1) * q.limit;

      const where: any = {};
      if (q.action) where.action = { contains: q.action };
      if (q.adminId) where.adminId = q.adminId;
      if (q.from || q.to) {
        where.createdAt = {};
        if (q.from) where.createdAt.gte = new Date(q.from);
        if (q.to) where.createdAt.lte = new Date(q.to);
      }

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          skip,
          take: q.limit,
          orderBy: { createdAt: "desc" },
          include: {
            admin: { select: { email: true, name: true, role: true } },
          },
        }),
        prisma.auditLog.count({ where }),
      ]);

      return reply.send(paginated(logs, total, q.page, q.limit, (request as any).requestId));
    },
  );
}
