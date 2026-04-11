/**
 * Auth validation schemas.
 */
import { z } from "zod";

export const walletVerifySchema = z.object({
  wallet: z.string().min(32).max(44),
  signature: z.string().min(64),
  nonce: z.string().min(10),
});

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export type WalletVerifyInput = z.infer<typeof walletVerifySchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
