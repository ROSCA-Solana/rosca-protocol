import { Worker, Job } from "bullmq";
import { Redis } from "ioredis";
import { NotificationService } from "../services/notifications";
import { JobName } from "../services/queue";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Webhook Worker — Processes blockchain events in the background.
 */
export function setupWebhookWorker(
  connection: Redis,
  notificationService: NotificationService,
) {
  const worker = new Worker(
    "webhooks",
    async (job: Job) => {
      if (job.name === JobName.HELIUS_WEBHOOK) {
        const events = Array.isArray(job.data) ? job.data : [job.data];
        
        for (const event of events) {
          try {
            await processHeliusEvent(event, notificationService);
          } catch (err) {
            console.error(`[Worker:Webhooks] Failed to process event ${event.signature}:`, err);
            throw err; // Allow BullMQ to retry
          }
        }
      }
    },
    { connection },
  );

  worker.on("completed", (job) => {
    console.log(`[Worker:Webhooks] Job ${job.id} completed`);
  });

  worker.on("failed", (job, err) => {
    console.error(`[Worker:Webhooks] Job ${job?.id} failed:`, err);
  });

  return worker;
}

/**
 * Logic to process individual Helius events (transferred from original routes/webhooks.ts)
 */
async function processHeliusEvent(
  event: any,
  notificationService: NotificationService,
): Promise<void> {
  const type = event.type || "";
  const description = event.description || "";

  if (description.includes("contribute") || type.includes("contribute")) {
     // Notify pod members
     notificationService.broadcastToPod("unknown", {
       type: "contribution:received",
       title: "New Contribution",
       body: "A member has contributed to the pod",
       timestamp: Date.now(),
     });
  } else if (description.includes("triggerRotation") || type.includes("triggerRotation")) {
    notificationService.broadcastToPod("unknown", {
      type: "rotation:completed",
      title: "Round Complete",
      body: "The round has been completed and funds have been distributed",
      timestamp: Date.now(),
    });
  } else if (description.includes("slashMember") || type.includes("slashMember")) {
    notificationService.broadcastToPod("unknown", {
      type: "slash:warning",
      title: "Member Slashed",
      body: "A member has been penalized for missing a contribution",
      timestamp: Date.now(),
    });
  } else if (description.includes("startPod") || type.includes("startPod")) {
    notificationService.broadcastToPod("unknown", {
      type: "pod:status",
      title: "Pod Status Updated",
      body: `Pod status changed to active`,
      timestamp: Date.now(),
    });
  }
}
