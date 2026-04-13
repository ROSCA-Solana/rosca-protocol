/**
 * Helius webhook handler — processes on-chain events in real-time.
 * Updates the off-chain DB and broadcasts via Socket.io.
 */
import { FastifyInstance } from "fastify";
import { createHmac } from "crypto";
import { PrismaClient } from "@prisma/client";
import { config } from "../config";
import { NotificationService } from "../services/notifications";
import { QueueService } from "../services/queue";

const prisma = new PrismaClient();

export async function webhookRoutes(
  app: FastifyInstance,
  notificationService: NotificationService,
  queueService: QueueService,
): Promise<void> {
  /**
   * POST /webhooks/helius
   * Processes transaction events from Helius.
   */
  app.post("/webhooks/helius", async (request, reply) => {
    // Validate HMAC if secret is configured
    if (config.webhooks.heliusSecret) {
      const signature = request.headers["x-helius-signature"] as string;
      if (!signature) {
        return reply.status(401).send({ error: "Missing webhook signature" });
      }

      const body = JSON.stringify(request.body);
      const expected = createHmac("sha256", config.webhooks.heliusSecret)
        .update(body)
        .digest("hex");

      if (signature !== expected) {
        return reply.status(401).send({ error: "Invalid webhook signature" });
      }
    }

    const events = request.body;

    try {
      // Offload to background worker
      await queueService.addWebhookJob(events);
      return reply.status(202).send({ queued: true });
    } catch (err: any) {
      app.log.error(err, "Failed to queue Helius event");
      return reply.status(500).send({ error: "Failed to queue event" });
    }
  });
}

/**
 * Process a single Helius transaction event.
 */
async function processHeliusEvent(
  event: any,
  notificationService: NotificationService,
  app: FastifyInstance,
): Promise<void> {
  // Helius enhanced transactions include instruction name in `type` or `description`
  const type = event.type || "";
  const description = event.description || "";

  // Look for ROSCA-specific instruction names
  if (description.includes("contribute") || type.includes("contribute")) {
    await handleContributionEvent(event, notificationService, app);
  } else if (description.includes("triggerRotation") || type.includes("triggerRotation")) {
    await handleRotationEvent(event, notificationService, app);
  } else if (description.includes("slashMember") || type.includes("slashMember")) {
    await handleSlashEvent(event, notificationService, app);
  } else if (description.includes("createPod") || type.includes("createPod")) {
    await handlePodCreatedEvent(event, app);
  } else if (description.includes("startPod") || type.includes("startPod")) {
    await handlePodStatusChange(event, "active", notificationService, app);
  } else if (description.includes("closePod") || type.includes("closePod")) {
    await handlePodStatusChange(event, "completed", notificationService, app);
  }
}

async function handleContributionEvent(
  event: any,
  notificationService: NotificationService,
  app: FastifyInstance,
): Promise<void> {
  app.log.info("Processing contribution event");
  // Extract pod and member info from the event accounts
  // Notify other pod members about the contribution
  const accounts = event.accountData || [];
  if (accounts.length > 0) {
    // Broadcast to pod room via Socket.io
    notificationService.broadcastToPod("unknown", {
      type: "contribution:received",
      title: "New Contribution",
      body: "A member has contributed to the pod",
      timestamp: Date.now(),
    });
  }
}

async function handleRotationEvent(
  event: any,
  notificationService: NotificationService,
  app: FastifyInstance,
): Promise<void> {
  app.log.info("Processing rotation event");
  notificationService.broadcastToPod("unknown", {
    type: "rotation:completed",
    title: "Round Complete",
    body: "The round has been completed and funds have been distributed",
    timestamp: Date.now(),
  });
}

async function handleSlashEvent(
  event: any,
  notificationService: NotificationService,
  app: FastifyInstance,
): Promise<void> {
  app.log.info("Processing slash event");
  // The slashed member's wallet would be extracted from the event
  // For now, broadcast a general notification
  notificationService.broadcastToPod("unknown", {
    type: "slash:warning",
    title: "Member Slashed",
    body: "A member has been penalized for missing a contribution",
    timestamp: Date.now(),
  });
}

async function handlePodCreatedEvent(event: any, app: FastifyInstance): Promise<void> {
  app.log.info("Processing pod creation event");
  // We could auto-create the off-chain pod record here
  // but it's better done explicitly via POST /pods/:podId/metadata
}

async function handlePodStatusChange(
  event: any,
  newStatus: string,
  notificationService: NotificationService,
  app: FastifyInstance,
): Promise<void> {
  app.log.info(`Pod status changed to: ${newStatus}`);
  notificationService.broadcastToPod("unknown", {
    type: "pod:status",
    title: "Pod Status Updated",
    body: `Pod status changed to ${newStatus}`,
    timestamp: Date.now(),
  });
}
