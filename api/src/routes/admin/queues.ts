import { FastifyInstance } from "fastify";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { FastifyAdapter } from "@bull-board/fastify";
import { QueueService } from "../../services/queue";

/**
 * Admin Queue Monitoring Route — Sets up Bull-Board.
 */
export async function queueMonitoringRoutes(
    app: FastifyInstance,
    queueService: QueueService
) {
    const serverAdapter = new FastifyAdapter();

    const queues = Array.from((queueService as any).queues.values()).map(
        (q: any) => new BullMQAdapter(q)
    );

    createBullBoard({
        queues,
        serverAdapter,
    });

    serverAdapter.setBasePath("/api/v1/admin/queues");
    
    // Register the bull-board adapter with Fastify
    await app.register(serverAdapter.registerPlugin(), {
        prefix: "/api/v1/admin/queues",
    });

    console.log("[Admin] Bull-board initialized at /api/v1/admin/queues");
}
