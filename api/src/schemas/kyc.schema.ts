/**
 * KYC validation schemas.
 */
import { z } from "zod";

export const kycInitiateSchema = z.object({
  idType: z.string().optional().default("NATIONAL_ID"),
  country: z.string().min(2).max(3).optional().default("NG"),
});

export type KycInitiateInput = z.infer<typeof kycInitiateSchema>;
