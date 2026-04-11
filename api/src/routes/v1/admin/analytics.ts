/**
 * Admin Analytics Routes.
 * Platform overview, pod trends, KYC pipeline.
 */
import { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma";
import { authenticate, requireAdmin } from "../../../middleware";
import { success } from "../../../types/api";
import { PlatformOverview } from "../../../types/models";

export async function adminAnalyticsRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /admin/analytics/overview
   * Platform-wide statistics.
   */
  app.get(
    "/admin/analytics/overview",
    { preHandler: [authenticate, requireAdmin] },
    async (request, reply) => {
      const [
        totalMembers,
        totalPods,
        activePods,
        completedPods,
        totalDisputes,
        openDisputes,
        kycVerified,
        kycPending,
        suspendedMembers,
        totalAdmins,
      ] = await Promise.all([
        prisma.member.count(),
        prisma.pod.count(),
        prisma.pod.count({ where: { status: "active" } }),
        prisma.pod.count({ where: { status: "completed" } }),
        prisma.dispute.count(),
        prisma.dispute.count({ where: { status: "open" } }),
        prisma.member.count({ where: { kycStatus: "verified" } }),
        prisma.member.count({ where: { kycStatus: "pending" } }),
        prisma.member.count({ where: { isSuspended: true } }),
        prisma.adminUser.count({ where: { isActive: true } }),
      ]);

      const overview: PlatformOverview & Record<string, number> = {
        totalMembers,
        totalPods,
        activePods,
        completedPods,
        totalDisputes,
        openDisputes,
        kycVerified,
        kycPending,
        suspendedMembers,
        totalAdmins,
      };

      return reply.send(success(overview));
    },
  );

  /**
   * GET /admin/analytics/pods
   * Pod creation and completion trends (last 30 days).
   */
  app.get(
    "/admin/analytics/pods",
    { preHandler: [authenticate, requireAdmin] },
    async (request, reply) => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentPods = await prisma.pod.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { status: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      });

      // Group by day
      const dailyCounts: Record<string, { created: number; completed: number }> = {};
      for (const pod of recentPods) {
        const day = pod.createdAt.toISOString().split("T")[0];
        if (!dailyCounts[day]) dailyCounts[day] = { created: 0, completed: 0 };
        dailyCounts[day].created++;
        if (pod.status === "completed") dailyCounts[day].completed++;
      }

      return reply.send(success({
        period: "30d",
        daily: dailyCounts,
        totalCreated: recentPods.length,
        totalCompleted: recentPods.filter((p) => p.status === "completed").length,
      }));
    },
  );

  /**
   * GET /admin/analytics/kyc
   * KYC pipeline metrics.
   */
  app.get(
    "/admin/analytics/kyc",
    { preHandler: [authenticate, requireAdmin] },
    async (request, reply) => {
      const [pending, processing, verified, rejected] = await Promise.all([
        prisma.member.count({ where: { kycStatus: "pending" } }),
        prisma.member.count({ where: { kycStatus: "processing" } }),
        prisma.member.count({ where: { kycStatus: "verified" } }),
        prisma.member.count({ where: { kycStatus: "rejected" } }),
      ]);

      return reply.send(success({
        pipeline: { pending, processing, verified, rejected },
        conversionRate: verified + rejected > 0
          ? Math.round((verified / (verified + rejected)) * 100)
          : 0,
      }));
    },
  );
}
