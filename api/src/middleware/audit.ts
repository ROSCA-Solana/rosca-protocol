/**
 * Audit logging middleware — records admin actions to the AuditLog table.
 */
import { FastifyRequest, FastifyReply } from "fastify";
import { AuthenticatedUser } from "../types/auth";
import { prisma } from "../lib/prisma";

/**
 * Create a preHandler that logs an admin action to the audit trail.
 *
 * Usage:
 *   { preHandler: [authenticate, requireAdmin, audit("user.suspend")] }
 *
 * The actual resource and values are captured from the request context.
 */
export function audit(action: string) {
  return async function auditHandler(
    request: FastifyRequest,
    _reply: FastifyReply,
  ): Promise<void> {
    // Store the action on the request so the route can attach resource/values
    (request as any).auditAction = action;
  };
}

/**
 * Write an audit log entry. Call this from within route handlers after
 * the operation completes successfully.
 *
 * @param request - Fastify request (must have authenticated user)
 * @param resource - What was affected, e.g. "member:wallet123"
 * @param oldValue - Previous state (optional)
 * @param newValue - New state (optional)
 */
export async function writeAuditLog(
  request: FastifyRequest,
  resource: string,
  oldValue?: any,
  newValue?: any,
): Promise<void> {
  const user = (request as any).user as AuthenticatedUser | undefined;
  if (!user?.adminId) return; // Only log admin actions

  const action = (request as any).auditAction as string | undefined;

  try {
    await prisma.auditLog.create({
      data: {
        adminId: user.adminId,
        action: action || "unknown",
        resource,
        oldValue: oldValue ? JSON.parse(JSON.stringify(oldValue)) : undefined,
        newValue: newValue ? JSON.parse(JSON.stringify(newValue)) : undefined,
        ipAddress: request.ip,
        userAgent: request.headers["user-agent"] || null,
        requestId: (request as any).requestId || null,
      },
    });
  } catch (err) {
    // Never let audit logging crash the request
    request.log.error(err, "Failed to write audit log");
  }
}
