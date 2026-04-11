/**
 * Pod validation schemas.
 */
import { z } from "zod";

export const podIdParamSchema = z.object({
  podId: z.string().min(32).max(44),
});

export const podMetadataSchema = z.object({
  name: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
});

export const podListQuerySchema = z.object({
  status: z.string().optional(),
  creator: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type PodIdParam = z.infer<typeof podIdParamSchema>;
export type PodMetadataInput = z.infer<typeof podMetadataSchema>;
export type PodListQuery = z.infer<typeof podListQuerySchema>;
