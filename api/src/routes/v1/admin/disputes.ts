/**
 * Admin Dispute Resolution Routes.
 */
import { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma";
import { authenticate, requireModerator, validate, audit, writeAuditLog } from "../../../middleware";
import { success, paginated } from "../../../types/api";
import { resolveDisputeSchema } from "../../../schemas/dispute.schema";
import { adminListQuerySchema } from "../../../schemas/admin.schema";
import { NotFoundError } from "../../../errors";

export async function adminDisputeRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /admin/disputes
   * List all disputes with filters.
   */
  app.get(
    "/admin/disputes",
    { preHandler: [authenticate, requireModerator, validate({ query: adminListQuerySchema })] },
    async (request, reply) => {
      const q = (request as any).validatedQuery;
      const skip = (q.page - 1) * q.limit;

      const where: any = {};
      if (q.status) where.status = q.status;
      if (q.search) {
        where.OR = [
          { podId: { contains: q.search } },
          { raisedBy: { contains: q.search } },
          { reason: { contains: q.search, mode: "insensitive" } },
        ];
      }

      const [disputes, total] = await Promise.all([
        prisma.dispute.findMany({
          where,
          skip,
          take: q.limit,
          orderBy: { createdAt: "desc" },
          include: { pod: { select: { name: true, status: true } } },
        }),
        prisma.dispute.count({ where }),
      ]);

      return reply.send(paginated(disputes, total, q.page, q.limit, (request as any).requestId));
    },
  );

  /**
   * PUT /admin/disputes/:id/resolve
   * Resolve or dismiss a dispute.
   */
  app.put(
    "/admin/disputes/:id/resolve",
    {
      preHandler: [
        authenticate,
        requireModerator,
        validate({ body: resolveDisputeSchema }),
        audit("dispute.resolve"),
      ],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { resolution, status } = (request as any).validatedBody;
      const user = (request as any).user;

      const dispute = await prisma.dispute.findUnique({ where: { id } });
      if (!dispute) throw new NotFoundError("Dispute");

      const updated = await prisma.dispute.update({
        where: { id },
        data: {
          status,
          resolution,
          resolvedBy: user.adminId || user.wallet,
          resolvedAt: new Date(),
        },
      });

      await writeAuditLog(
        request,
        `dispute:${id}`,
        { status: dispute.status },
        { status, resolution },
      );

      return reply.send(success(updated));
    },
  );
}
