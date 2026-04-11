/**
 * Member validation schemas.
 */
import { z } from "zod";

export const walletParamSchema = z.object({
  wallet: z.string().min(32).max(44),
});

export const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type WalletParam = z.infer<typeof walletParamSchema>;
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;
