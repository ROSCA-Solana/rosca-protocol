/**
 * Centralized configuration with Zod validation.
 * Fails fast on startup if required env vars are missing.
 */
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),

  // Solana
  SOLANA_RPC_URL: z.string().url(),
  PROGRAM_ID: z.string().min(32),
  BACKEND_KEYPAIR_PATH: z.string(),

  // Auth
  JWT_SECRET: z.string().min(16),

  // KYC (optional — stub mode if not set)
  SMILE_PARTNER_ID: z.string().optional().default(""),
  SMILE_API_KEY: z.string().optional().default(""),
  SMILE_ENVIRONMENT: z.enum(["sandbox", "production"]).optional().default("sandbox"),

  // Webhooks
  HELIUS_WEBHOOK_SECRET: z.string().optional().default(""),

  // Server
  PORT: z.string().optional().default("3001"),
  CORS_ORIGIN: z.string().optional().default("http://localhost:3000"),
  REDIS_URL: z.string().optional().default("redis://localhost:6379"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(parsed.error.format());
  process.exit(1);
}

export const config = {
  db: {
    url: parsed.data.DATABASE_URL,
  },
  solana: {
    rpcUrl: parsed.data.SOLANA_RPC_URL,
    programId: parsed.data.PROGRAM_ID,
    backendKeypairPath: parsed.data.BACKEND_KEYPAIR_PATH,
  },
  auth: {
    jwtSecret: parsed.data.JWT_SECRET,
  },
  kyc: {
    partnerId: parsed.data.SMILE_PARTNER_ID,
    apiKey: parsed.data.SMILE_API_KEY,
    environment: parsed.data.SMILE_ENVIRONMENT as "sandbox" | "production",
    isConfigured: !!(parsed.data.SMILE_PARTNER_ID && parsed.data.SMILE_API_KEY),
  },
  webhooks: {
    heliusSecret: parsed.data.HELIUS_WEBHOOK_SECRET,
  },
  server: {
    port: parseInt(parsed.data.PORT, 10),
    corsOrigin: parsed.data.CORS_ORIGIN,
  },
  redis: {
    url: parsed.data.REDIS_URL,
  },
};
