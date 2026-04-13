import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import { Program, AnchorProvider, Idl } from '@coral-xyz/anchor';

// Use standard devnet for 2026 deployment
const RPC_URL = clusterApiUrl('devnet');
const PROGRAM_ID = new PublicKey('AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb'); // Placeholder for user's deployed program

export function getAnchorProvider(walletAdapter: any) {
  const connection = new Connection(RPC_URL, 'confirmed');
  const provider = new AnchorProvider(
    connection,
    walletAdapter, // Assumes the adapter follows the standard Wallet interface
    { preflightCommitment: 'confirmed' }
  );
  return provider;
}

// Scaffolding for transaction logic
export async function createPod(provider: AnchorProvider, params: any) {
  // This will be wired to the IDL in the next step
  console.log('Wiring create_pod with params:', params);
}

export async function joinPod(provider: AnchorProvider, podAddress: string) {
  console.log('Wiring join_pod for:', podAddress);
}
