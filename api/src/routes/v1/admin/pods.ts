/**
 * Admin Pod Management Routes.
 * Pod oversight, freezing/unfreezing.
 */
import { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma";
import { authenticate, requireAdmin, requireSupport, validate, audit, writeAuditLog } from "../../../middleware";
import { success, paginated } from "../../../types/api";
import { podIdParamSchema, podListQuerySchema } from "../../../schemas/pod.schema";
import { freezePodSchema, adminListQuerySchema } from "../../../schemas/admin.schema";
import { NotFoundError } from "../../../errors";

export async function adminPodRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /admin/pods
   * List all pods with advanced filters.
   */
  app.get(
    "/admin/pods",
    { preHandler: [authenticate, requireSupport, validate({ query: adminListQuerySchema })] },
    async (request, reply) => {
      const q = (request as any).validatedQuery;
      const skip = (q.page - 1) * q.limit;

      const where: any = {};
      if (q.status) where.status = q.status;
      if (q.search) {
        where.OR = [
          { name: { contains: q.search, mode: "insensitive" } },
          { podId: { contains: q.search } },
          { creatorWallet: { contains: q.search } },
        ];
      }

      const [pods, total] = await Promise.all([
        prisma.pod.findMany({
          where,
          skip,
          take: q.limit,
          orderBy: { [q.sortBy]: q.sortOrder },
          include: { _count: { select: { disputes: true } } },
        }),
        prisma.pod.count({ where }),
      ]);

      return reply.send(paginated(pods, total, q.page, q.limit, (request as any).requestId));
    },
  );

  /**
   * PUT /admin/pods/:podId/freeze
   * Freeze a pod — prevents contributions and rotations.
   */
  app.put(
    "/admin/pods/:podId/freeze",
    {
      preHandler: [
        authenticate,
        requireAdmin,
        validate({ params: podIdParamSchema, body: freezePodSchema }),
        audit("pod.freeze"),
      ],
    },
    async (request, reply) => {
      const { podId } = (request as any).validatedParams;
      const { reason } = (request as any).validatedBody;
      const user = (request as any).user;

      const pod = await prisma.pod.findUnique({ where: { podId } });
      if (!pod) throw new NotFoundError("Pod");

      const updated = await prisma.pod.update({
        where: { podId },
        data: {
          isFrozen: true,
          frozenBy: user.adminId || user.wallet,
          frozenReason: reason,
        },
      });

      await writeAuditLog(request, `pod:${podId}`, { isFrozen: false }, { isFrozen: true, reason });

      return reply.send(success(updated));
    },
  );

  /**
   * PUT /admin/pods/:podId/unfreeze
   * Unfreeze a previously frozen pod.
   */
  app.put(
    "/admin/pods/:podId/unfreeze",
    {
      preHandler: [
        authenticate,
        requireAdmin,
        validate({ params: podIdParamSchema }),
        audit("pod.unfreeze"),
      ],
    },
    async (request, reply) => {
      const { podId } = (request as any).validatedParams;

      const pod = await prisma.pod.findUnique({ where: { podId } });
      if (!pod) throw new NotFoundError("Pod");

      const updated = await prisma.pod.update({
        where: { podId },
        data: { isFrozen: false, frozenBy: null, frozenReason: null },
      });

      await writeAuditLog(request, `pod:${podId}`, { isFrozen: true }, { isFrozen: false });

      return reply.send(success(updated));
    },
  );
}
