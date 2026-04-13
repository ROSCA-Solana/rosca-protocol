/**
 * ROSCA Protocol — Backend API Server (Enterprise)
 *
 * Main entry point. Features:
 * - CORS, Helmet, JWT, Rate Limiting plugins
 * - Global middleware: request ID, error handler
 * - Socket.io for real-time notifications
 * - Versioned routes under /api/v1/
 * - RBAC with 5 roles
 * - Audit logging for admin actions
 */
/* eslint-disable @typescript-eslint/no-var-requires */
import Fastify, { FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { randomUUID } from "crypto";
import { config } from "./config";
import { requestId } from "./middleware/request-id";
import { errorHandler } from "./middleware/error-handler";
import { NotificationService } from "./services/notifications";
import { registerRoutes } from "./routes";
import { QueueService } from "./services/queue";
import { setupWebhookWorker } from "./workers/webhookWorker";
import { setupCrankWorker } from "./workers/crankWorker";
import { success } from "./types/api";
import { version } from "../package.json";

async function main() {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === "production" ? "info" : "debug",
      transport:
        process.env.NODE_ENV !== "production"
          ? { target: "pino-pretty", options: { colorize: true } }
          : undefined,
    },
    requestIdHeader: "x-request-id",
    genReqId: () => randomUUID(),
  });

  // -----------------------------------------------------------------------
  // Plugins
  // -----------------------------------------------------------------------

  await app.register(cors, {
    origin: config.server.corsOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(jwt, {
    secret: config.auth.jwtSecret,
  });

  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
    keyGenerator: (request: FastifyRequest) => {
      const user = (request as any).user;
      return user?.wallet || request.ip;
    },
  });

  // -----------------------------------------------------------------------
  // Global Hooks
  // -----------------------------------------------------------------------

  // Attach request ID to every request
  app.addHook("onRequest", requestId);

  // Global error handler
  app.setErrorHandler(errorHandler);

  // -----------------------------------------------------------------------
  // Health Check (outside /api/v1 prefix)
  // -----------------------------------------------------------------------

  app.get("/health", async (_request: FastifyRequest) => {
    return success({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: version,
      program: config.solana.programId,
    });
  });

  // -----------------------------------------------------------------------
  // Socket.io + Routes
  // -----------------------------------------------------------------------

  // Initialize Socket.io on the underlying HTTP server
  const notificationService = new NotificationService(
    app.server,
    config.server.corsOrigin,
  );

  // Initialize Queue Service + Workers
  const queueService = new QueueService();
  const redisConn = queueService.getConnection();

  // Start background workers
  setupWebhookWorker(redisConn, notificationService);
  setupCrankWorker(redisConn);

  // Schedule repeatable jobs (e.g., Crank every 10m)
  await queueService.setupRepeatableJobs();

  // Register routes BEFORE ready/listen (Fastify requirement)
  await registerRoutes(app, notificationService, queueService);

  // -----------------------------------------------------------------------
  // Start Server
  // -----------------------------------------------------------------------

  app.listen({ port: config.server.port, host: "0.0.0.0" }, (err: Error | null, address: string) => {
    if (err) {
      app.log.error(err);
      process.exit(1);
    }
    console.log(`
╔═══════════════════════════════════════════════════════╗
║          ROSCA Protocol — Backend API v${version.padEnd(7)} ║
╠═══════════════════════════════════════════════════════╣
║  Server:     ${address.padEnd(39)}║
║  Program:    ${config.solana.programId.substring(0, 39).padEnd(39)}║
║  KYC Mode:   ${(config.kyc.isConfigured ? "Smile Identity (Live)" : "STUB Mode").padEnd(39)}║
║  Rate Limit: ${"100 req/min".padEnd(39)}║
║  API Prefix: ${"/api/v1".padEnd(39)}║
╚═══════════════════════════════════════════════════════╝
    `);
  });

  // Graceful shutdown
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, async () => {
      console.log(`\n[Server] Received ${signal}, shutting down...`);
      await queueService.close();
      await app.close();
      process.exit(0);
    });
  }
}

main().catch((err: Error) => {
  console.error("Fatal error starting server:", err);
  process.exit(1);
});
