/**
 * Notification routes — history and read status.
 * Real-time delivery is handled by Socket.io in the notification service.
 */
import { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";
import { requireAuth } from "../lib/auth";

const prisma = new PrismaClient();

export async function notificationRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /notifications
   * List notification history for the authenticated user.
   */
  app.get("/notifications", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };
    const query = request.query as { limit?: string; offset?: string; unreadOnly?: string };

    const limit = Math.min(parseInt(query.limit || "50", 10), 200);
    const offset = parseInt(query.offset || "0", 10);
    const unreadOnly = query.unreadOnly === "true";

    const where: any = { wallet: user.wallet };
    if (unreadOnly) where.read = false;

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.notification.count({ where }),
    ]);

    return reply.send({ notifications, total, limit, offset });
  });

  /**
   * PUT /notifications/:id/read
   * Mark a single notification as read.
   */
  app.put("/notifications/:id/read", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };
    const { id } = request.params as { id: string };

    const notification = await prisma.notification.findFirst({
      where: { id, wallet: user.wallet },
    });

    if (!notification) {
      return reply.status(404).send({ error: "Notification not found" });
    }

    await prisma.notification.update({
      where: { id },
      data: { read: true },
    });

    return reply.send({ success: true });
  });

  /**
   * PUT /notifications/read-all
   * Mark all notifications as read for the authenticated user.
   */
  app.put("/notifications/read-all", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };

    const result = await prisma.notification.updateMany({
      where: { wallet: user.wallet, read: false },
      data: { read: true },
    });

    return reply.send({ success: true, updated: result.count });
  });
}
