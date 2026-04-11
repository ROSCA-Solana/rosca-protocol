/**
 * Dispute validation schemas.
 */
import { z } from "zod";

export const createDisputeSchema = z.object({
  podId: z.string().min(32),
  reason: z.string().min(10).max(1000),
});

export const resolveDisputeSchema = z.object({
  resolution: z.string().min(5).max(1000),
  status: z.enum(["resolved", "dismissed"]),
});

export type CreateDisputeInput = z.infer<typeof createDisputeSchema>;
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>;
