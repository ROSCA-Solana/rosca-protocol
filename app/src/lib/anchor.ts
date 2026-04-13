import { Connection, PublicKey, SystemProgram, clusterApiUrl } from '@solana/web3.js';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import idl from './rosca.json';

const RPC_URL = clusterApiUrl('devnet');
const PROGRAM_ID = new PublicKey(idl.address);

// Constants for testing on Devnet
const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const DEVNET_USDC_MINT = new PublicKey('4zMMCGSZzmq2UnMmihfNFbP6VvcUMp8F2C9R11LSCnRR'); // Official Circle Devnet USDC
const PROTOCOL_TREASURY = new PublicKey('8Dhqcd2a1GW4CKHwGLsqARqyXAozD3Y4riinDSEqrfCN');

/**
 * Manual ATA derivation (avoiding extra dependencies)
 */
function getATAAddress(wallet: PublicKey, mint: PublicKey): PublicKey {
  const [address] = PublicKey.findProgramAddressSync(
    [wallet.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  return address;
}

export function getAnchorProvider(walletAdapter: any) {
  const connection = new Connection(RPC_URL, 'confirmed');
  const provider = new AnchorProvider(
    connection,
    walletAdapter,
    { preflightCommitment: 'confirmed' }
  );
  return provider;
}

export async function createPod(provider: AnchorProvider, data: any) {
  const program = new Program(idl as any, provider);
  const { name, contribution, cycle, maxMembers, isPrivate, yieldEnabled, rotationType, creatorSlot } = data;

  const podId = PublicKey.unique(); 

  const [podAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('pod'), podId.toBuffer()],
    program.programId
  );

  const [memberAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('member'), provider.wallet.publicKey.toBuffer()],
    program.programId
  );

  const rotationTypeEnum = { [rotationType]: {} };
  const amountBN = new BN(contribution).mul(new BN(10).pow(new BN(6)));

  try {
    const tx = await program.methods
      .createPod(
        podId,
        amountBN,
        cycle,
        maxMembers,
        isPrivate,
        yieldEnabled,
        rotationTypeEnum,
        creatorSlot === null ? null : creatorSlot
      )
      .accounts({
        creator: provider.wallet.publicKey,
        podAccount,
        memberAccount,
        protocolTreasury: PROTOCOL_TREASURY,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return { signature: tx, podAddress: podAccount.toString() };
  } catch (err) {
    console.error('On-chain creation failed:', err);
    throw err;
  }
}

export async function contributeToPod(provider: AnchorProvider, podAddress: string) {
  const program = new Program(idl as any, provider);
  const podAccount = new PublicKey(podAddress);

  // 1. Derive required accounts
  const [memberAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('member'), provider.wallet.publicKey.toBuffer()],
    program.programId
  );

  const [vault] = PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), podAccount.toBuffer()],
    program.programId
  );

  const memberUsdcAccount = getATAAddress(provider.wallet.publicKey, DEVNET_USDC_MINT);

  console.log('Contributing to Pod:', { podAddress, vault: vault.toString(), memberATA: memberUsdcAccount.toString() });

  try {
    const tx = await program.methods
      .contribute()
      .accounts({
        member: provider.wallet.publicKey,
        podAccount,
        memberAccount,
        memberUsdcAccount,
        vault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    return tx;
  } catch (err) {
    console.error('On-chain contribution failed:', err);
    throw err;
  }
}

export async function joinPod(provider: AnchorProvider, podAddress: string, preferredSlot: number | null = null) {
  const program = new Program(idl as any, provider);
  const podAccount = new PublicKey(podAddress);
  
  const [memberAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('member'), provider.wallet.publicKey.toBuffer()],
    program.programId
  );

  try {
    const tx = await program.methods
      .joinPod(preferredSlot)
      .accounts({
        member: provider.wallet.publicKey,
        podAccount,
        memberAccount,
        protocolTreasury: PROTOCOL_TREASURY,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  } catch (err) {
    console.error('On-chain join failed:', err);
    throw err;
  }
}

export async function updateKycOnChain(provider: AnchorProvider, memberWallet: string, identityHash: number[]) {
  const program = new Program(idl as any, provider);
  const memberPubkey = new PublicKey(memberWallet);
  
  const [memberAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('member'), memberPubkey.toBuffer()],
    program.programId
  );

  // identityHash must be exactly 32 bytes for the [u8; 32] in Rust
  const hashArray = Array.from(new Uint8Array(identityHash).slice(0, 32));
  if (hashArray.length < 32) {
    while (hashArray.length < 32) hashArray.push(0);
  }

  try {
    const tx = await program.methods
      .updateKyc(hashArray)
      .accounts({
        backendAuthority: provider.wallet.publicKey,
        memberAccount,
      })
      .rpc();

    return tx;
  } catch (err) {
    console.error('On-chain KYC update failed:', err);
    throw err;
  }
}
