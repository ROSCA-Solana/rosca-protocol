/**
 * Admin-specific validation schemas.
 */
import { z } from "zod";

export const createAdminSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(2).max(100),
  role: z.enum(["admin", "moderator", "support"]),
});

export const updateAdminRoleSchema = z.object({
  role: z.enum(["admin", "moderator", "support"]),
});

export const suspendUserSchema = z.object({
  reason: z.string().min(5).max(500),
});

export const kycOverrideSchema = z.object({
  kycStatus: z.enum(["verified", "rejected", "pending"]),
  reason: z.string().min(5).max(500),
});

export const freezePodSchema = z.object({
  reason: z.string().min(5).max(500),
});

export const adminListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  role: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  action: z.string().optional(),
  adminId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminRoleInput = z.infer<typeof updateAdminRoleSchema>;
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;
export type KycOverrideInput = z.infer<typeof kycOverrideSchema>;
export type FreezePodInput = z.infer<typeof freezePodSchema>;
export type AdminListQuery = z.infer<typeof adminListQuerySchema>;
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;
