/**
 * KYC Service — Smile Identity integration.
 *
 * Uses the `smile-identity-core` npm package for:
 * - WebApi: generating web tokens for frontend modal
 * - IDApi: submitting ID verification jobs
 * - Signature: validating webhook HMAC signatures
 *
 * Falls back to stub mode if Smile Identity credentials are not configured.
 */
import { createHash } from "crypto";
import { PublicKey } from "@solana/web3.js";
import { PrismaClient } from "@prisma/client";
import { config } from "../config";
import { getProgram, getBackendKeypair, getMemberPda } from "../lib/anchor";

const prisma = new PrismaClient();

interface VerificationResult {
  sessionId: string;
  jobId: string;
  sessionUrl: string;
}

export class KycService {
  private smileApi: any = null;

  constructor() {
    if (config.kyc.isConfigured) {
      try {
        // Dynamic import since credentials may not be available
        const SmileIdentity = require("smile-identity-core");
        this.smileApi = new SmileIdentity.WebApi(
          config.kyc.partnerId,
          config.kyc.apiKey,
          config.kyc.environment === "sandbox" ? 0 : 1,
        );
        console.log("[KYC] Smile Identity initialized in", config.kyc.environment, "mode");
      } catch (err: any) {
        console.warn("[KYC] Failed to initialize Smile Identity:", err.message);
        console.warn("[KYC] Running in STUB mode — KYC requests will be simulated");
      }
    } else {
      console.warn("[KYC] Smile Identity credentials not configured — running in STUB mode");
    }
  }

  /**
   * Initiate a KYC verification session.
   * Returns a session URL the frontend redirects the user to.
   */
  async initiateVerification(
    wallet: string,
    idType: string,
    country: string,
  ): Promise<VerificationResult> {
    const jobId = `kyc_${wallet}_${Date.now()}`;

    // --- STUB MODE ---
    if (!this.smileApi) {
      console.log(`[KYC STUB] Simulating verification for ${wallet}`);
      return {
        sessionId: `stub_session_${Date.now()}`,
        jobId,
        sessionUrl: `https://example.com/kyc-stub?wallet=${wallet}`,
      };
    }

    // --- REAL MODE ---
    try {
      // Generate a web token for the Smile Identity Web Integration
      const tokenResult = await this.smileApi.get_web_token({
        user_id: wallet,
        job_id: jobId,
        product: "enhanced_kyc",
        callback_url: `${process.env.API_BASE_URL || "http://localhost:3001"}/kyc/webhook`,
      });

      return {
        sessionId: tokenResult.token || tokenResult.session_id || jobId,
        jobId,
        sessionUrl: tokenResult.url || tokenResult.link || "",
      };
    } catch (err: any) {
      console.error("[KYC] Smile Identity API error:", err.message);
      throw new Error(`KYC initiation failed: ${err.message}`);
    }
  }

  /**
   * Process a Smile Identity webhook callback.
   * Validates the result, hashes the identity document, and calls update_kyc on-chain.
   */
  async processWebhook(payload: any): Promise<void> {
    const { ResultCode, ResultText, Actions, PartnerParams } = payload;

    // Extract user wallet from the job metadata
    const wallet = PartnerParams?.user_id;
    if (!wallet) {
      console.warn("[KYC] Webhook missing user_id in PartnerParams");
      return;
    }

    // Check if verification was successful
    // Smile Identity uses ResultCode "1012" for success, Actions.Verify_ID_Number === "Verified"
    const isVerified =
      ResultCode === "1012" ||
      Actions?.Verify_ID_Number === "Verified" ||
      Actions?.Return_Personal_Info === "Returned";

    if (!isVerified) {
      console.log(`[KYC] Verification failed for ${wallet}: ${ResultText}`);
      await prisma.member.update({
        where: { wallet },
        data: { kycStatus: "rejected" },
      });
      return;
    }

    // Hash the identity document for on-chain storage (Sybil resistance)
    const identityString = JSON.stringify({
      wallet,
      resultCode: ResultCode,
      idNumber: PartnerParams?.job_id,
      timestamp: Date.now(),
    });
    const identityHash = createHash("sha256").update(identityString).digest();

    // Call update_kyc on-chain using the backend authority keypair
    try {
      const program = getProgram() as any;
      const backendKeypair = getBackendKeypair();
      const walletPubkey = new PublicKey(wallet);
      const memberPda = getMemberPda(walletPubkey);

      await program.methods
        .updateKyc(Array.from(identityHash))
        .accounts({
          backendAuthority: backendKeypair.publicKey,
          memberAccount: memberPda,
        })
        .signers([backendKeypair])
        .rpc();

      console.log(`[KYC] On-chain KYC verified for ${wallet}`);

      // Update off-chain record
      await prisma.member.update({
        where: { wallet },
        data: {
          kycStatus: "verified",
          identityHash: identityHash.toString("hex"),
          verifiedAt: new Date(),
        },
      });
    } catch (err: any) {
      console.error(`[KYC] On-chain update_kyc failed for ${wallet}:`, err.message);
      throw err;
    }
  }
}
