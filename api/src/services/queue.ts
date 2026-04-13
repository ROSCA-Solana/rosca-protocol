import { Queue, QueueOptions } from "bullmq";
import { Redis } from "ioredis";
import { config } from "../config";

/**
 * Job Names for the ROSCA Protocol
 */
export enum JobName {
  HELIUS_WEBHOOK = "helius-webhook",
  CRANK_CHECK = "crank-check-pods",
  NOTIFICATION_PUSH = "notification-push",
}

/**
 * Queue Service — Manages background job queues for the API.
 */
export class QueueService {
  private redisConnection: Redis;
  private queues: Map<string, Queue> = new Map();

  constructor() {
    this.redisConnection = new Redis(config.redis.url, {
      maxRetriesPerRequest: null, // Required by BullMQ
    });

    console.log("[Queue] Redis connection initialized for BullMQ");
    this.initializeQueues();
  }

  /**
   * Initialize all protocol queues.
   */
  private initializeQueues(): void {
    const queueOptions: QueueOptions = {
      connection: this.redisConnection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: 100, // Keep last 100 failed jobs for debugging
      },
    };

    this.queues.set("webhooks", new Queue("webhooks", queueOptions));
    this.queues.set("tasks", new Queue("tasks", queueOptions));
    
    console.log("[Queue] Webhooks and Tasks queues initialized");
  }

  /**
   * Add a Helius webhook event to the queue for processing.
   */
  async addWebhookJob(payload: any): Promise<void> {
    const queue = this.queues.get("webhooks");
    if (!queue) throw new Error("Webhooks queue not initialized");

    await queue.add(JobName.HELIUS_WEBHOOK, payload);
  }

  /**
   * Add a generic task to the tasks queue.
   */
  async addTask(name: JobName, data: any, options: any = {}): Promise<void> {
    const queue = this.queues.get("tasks");
    if (!queue) throw new Error("Tasks queue not initialized");

    await queue.add(name, data, options);
  }

  /**
   * Configure repeatable jobs (like the Crank).
   */
  async setupRepeatableJobs(): Promise<void> {
    const queue = this.queues.get("tasks");
    if (!queue) return;

    // Cron every 10 minutes
    await queue.add(
      JobName.CRANK_CHECK,
      {},
      {
        repeat: {
          pattern: "*/10 * * * *",
        },
      },
    );
    console.log("[Queue] Repeatable Crank job scheduled (every 10m)");
  }

  /**
   * Get the underlying Redis connection for worker initialization.
   */
  getConnection(): Redis {
    return this.redisConnection;
  }

  /**
   * Graceful shutdown.
   */
  async close(): Promise<void> {
    for (const queue of this.queues.values()) {
      await queue.close();
    }
    await this.redisConnection.quit();
  }
}
