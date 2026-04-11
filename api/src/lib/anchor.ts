/**
 * Anchor/Solana initialization helpers.
 * Loads the backend authority keypair and Anchor program at startup.
 */
import { Program, AnchorProvider, Wallet } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";
import { config } from "../config";

let _connection: Connection | null = null;
let _backendKeypair: Keypair | null = null;
let _program: Program | null = null;

/**
 * Get a shared Solana connection (singleton).
 */
export function getConnection(): Connection {
  if (!_connection) {
    _connection = new Connection(config.solana.rpcUrl, "confirmed");
  }
  return _connection;
}

/**
 * Load the backend authority keypair from disk.
 */
export function getBackendKeypair(): Keypair {
  if (!_backendKeypair) {
    const resolved = path.resolve(__dirname, "../../", config.solana.backendKeypairPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Backend keypair not found at: ${resolved}`);
    }
    const keyData = JSON.parse(fs.readFileSync(resolved, "utf-8"));
    _backendKeypair = Keypair.fromSecretKey(Uint8Array.from(keyData));
  }
  return _backendKeypair;
}

/**
 * Get the initialized Anchor program (singleton).
 */
export function getProgram(): Program {
  if (!_program) {
    const connection = getConnection();
    const keypair = getBackendKeypair();
    const wallet = new Wallet(keypair);
    const provider = new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
    });

    // Load IDL from build artifacts
    const idlPath = path.resolve(__dirname, "../../target/idl/rosca.json");
    if (!fs.existsSync(idlPath)) {
      // Fallback: try from the project root
      const altPath = path.resolve(__dirname, "../../../target/idl/rosca.json");
      if (!fs.existsSync(altPath)) {
        throw new Error(`IDL not found. Run 'anchor build' first. Checked:\n  ${idlPath}\n  ${altPath}`);
      }
      const idl = JSON.parse(fs.readFileSync(altPath, "utf-8"));
      _program = new Program(idl, provider);
    } else {
      const idl = JSON.parse(fs.readFileSync(idlPath, "utf-8"));
      _program = new Program(idl, provider);
    }
  }
  return _program;
}

/**
 * Get the program ID as a PublicKey.
 */
export function getProgramId(): PublicKey {
  return new PublicKey(config.solana.programId);
}

/**
 * Derive a member PDA from a wallet address.
 */
export function getMemberPda(wallet: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("member"), wallet.toBuffer()],
    getProgramId(),
  )[0];
}

/**
 * Derive a pod PDA from a pod ID.
 */
export function getPodPda(podId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("pod"), podId.toBuffer()],
    getProgramId(),
  )[0];
}

/**
 * Derive a vault PDA from a pod PDA.
 */
export function getVaultPda(podPda: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), podPda.toBuffer()],
    getProgramId(),
  )[0];
}
