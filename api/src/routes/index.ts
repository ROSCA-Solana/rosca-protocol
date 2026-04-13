/**
 * Route registration — wires all v1 routes and admin routes.
 */
import { FastifyInstance } from "fastify";
import { NotificationService } from "../services/notifications";

// v1 routes
import { authRoutes } from "./v1/auth";
import { kycRoutes } from "./kyc";
import { podRoutes } from "./pods";
import { memberRoutes } from "./members";
import { notificationRoutes } from "./notifications";
import { chatRoutes } from "./chat";
import { webhookRoutes } from "./webhooks";
import { disputeRoutes } from "./disputes";

// Admin routes
import { adminUserRoutes } from "./v1/admin/users";
import { adminPodRoutes } from "./v1/admin/pods";
import { adminDisputeRoutes } from "./v1/admin/disputes";
import { adminAnalyticsRoutes } from "./v1/admin/analytics";
import { adminSystemRoutes } from "./v1/admin/system";

/**
 * Register all routes under /api/v1/ prefix.
 */
export async function registerRoutes(
  app: FastifyInstance,
  notificationService: NotificationService,
): Promise<void> {
  // --- Public + Member Routes ---
  await app.register(
    async (v1) => {
      await v1.register(authRoutes);
      await v1.register(kycRoutes);
      await v1.register(podRoutes);
      await v1.register(memberRoutes);
      await v1.register(notificationRoutes);
      await v1.register(disputeRoutes);
      await v1.register(
        async (instance) => webhookRoutes(instance, notificationService),
      );

      // --- Admin Routes ---
      await v1.register(adminUserRoutes);
      await v1.register(adminPodRoutes);
      await v1.register(adminDisputeRoutes);
      await v1.register(adminAnalyticsRoutes);
      await v1.register(adminSystemRoutes);
    },
    { prefix: "/api/v1" },
  );
}
