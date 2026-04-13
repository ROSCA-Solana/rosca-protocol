import { FastifyInstance } from "fastify";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { requireAuth } from "../lib/auth";

const prisma = new PrismaClient();

const chatSchema = z.object({
  text: z.string().min(1).max(1000),
});

export async function chatRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /pods/:podId/chat
   * Fetch recent messages for a pod.
   */
  app.get("/pods/:podId/chat", { preHandler: [requireAuth] }, async (request, reply) => {
    const { podId } = request.params as { podId: string };
    
    // Check if pod exists
    const pod = await prisma.pod.findUnique({ where: { podId } });
    if (!pod) return reply.status(404).send({ error: "Pod not found" });

    const messages = await prisma.chatMessage.findMany({
      where: { podId },
      orderBy: { timestamp: "asc" },
      take: 50
    });

    return reply.send({ messages });
  });

  /**
   * POST /pods/:podId/chat
   * Post a new message.
   */
  app.post("/pods/:podId/chat", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = (request as any).user as { wallet: string };
    const { podId } = request.params as { podId: string };

    const parsed = chatSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: "Bad Request", details: parsed.error.format() });

    // Check if pod exists
    const pod = await prisma.pod.findUnique({ where: { podId } });
    if (!pod) return reply.status(404).send({ error: "Pod not found" });

    const message = await prisma.chatMessage.create({
      data: {
        podId,
        wallet: user.wallet,
        text: parsed.data.text
      }
    });

    return reply.status(201).send({ success: true, message });
  });
}
