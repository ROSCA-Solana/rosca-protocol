import { Connection, PublicKey, SystemProgram, clusterApiUrl, Transaction, ComputeBudgetProgram } from '@solana/web3.js';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol';
import { isMobile } from './wallet';
import idl from './rosca.json';

const RPC_URL = clusterApiUrl('devnet');
const PROGRAM_ID = new PublicKey(idl.address);

// Constants for testing on Devnet
const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const DEVNET_USDC_MINT = new PublicKey('4zMMCGSZzmq2UnMmihfNFbP6VvcUMp8F2C9R11LSCnRR');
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
  
  // Custom wallet for MWA
  let wallet = walletAdapter;
  if (isMobile()) {
    wallet = {
      publicKey: walletAdapter.publicKey ? new PublicKey(walletAdapter.publicKey) : null,
      signTransaction: async (tx: Transaction) => {
        return await transact(async (mobileWallet: any) => {
          const authToken = localStorage.getItem('rosca_mwa_auth_token');
          await mobileWallet.reauthorize({ auth_token: authToken, identity: { name: 'Rosca' } });
          const [signedTx] = await mobileWallet.signTransactions({ transactions: [tx] });
          return signedTx;
        });
      },
      signAllTransactions: async (txs: Transaction[]) => {
        return await transact(async (mobileWallet: any) => {
          const authToken = localStorage.getItem('rosca_mwa_auth_token');
          await mobileWallet.reauthorize({ auth_token: authToken, identity: { name: 'Rosca' } });
          return await mobileWallet.signTransactions({ transactions: txs });
        });
      }
    };
  }

  const provider = new AnchorProvider(
    connection,
    wallet,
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
      .preInstructions([
        ComputeBudgetProgram.setComputeUnitLimit({ units: 400000 })
      ])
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

  const [memberAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('member'), provider.wallet.publicKey.toBuffer()],
    program.programId
  );

  const [vault] = PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), podAccount.toBuffer()],
    program.programId
  );

  const memberUsdcAccount = getATAAddress(provider.wallet.publicKey, DEVNET_USDC_MINT);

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
      .preInstructions([
        ComputeBudgetProgram.setComputeUnitLimit({ units: 400000 })
      ])
      .rpc();
    return tx;
  } catch (err) {
    console.error('On-chain contribution failed:', err);
    throw err;
  }
}

export async function triggerPodRotation(provider: AnchorProvider, podAddress: string) {
  const program = new Program(idl as any, provider);
  const podPubkey = new PublicKey(podAddress);

  try {
    // 1. Fetch Pod Data to identify the winner
    const podData = await program.account.podAccount.fetch(podPubkey);
    
    // 2. Identify the winner for the CURRENT round
    // rotation_order tracks the payout order
    const winner = podData.rotationOrder[podData.rotationIndex];
    if (!winner) throw new Error('No winner found for this slot');

    // 3. Derive necessary accounts
    const winnerUsdcAccount = getATAAddress(winner, DEVNET_USDC_MINT);
    const [vault] = PublicKey.findProgramAddressSync(
      [Buffer.from('vault'), podPubkey.toBuffer()],
      program.programId
    );

    console.log('Triggering Rotation:', { podAddress, winner: winner.toString(), winnerATA: winnerUsdcAccount.toString() });

    // 4. Execute instruction
    const tx = await program.methods
      .triggerRotation()
      .accounts({
        caller: provider.wallet.publicKey,
        podAccount: podPubkey,
        vault,
        winnerUsdcAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .preInstructions([
        ComputeBudgetProgram.setComputeUnitLimit({ units: 400000 })
      ])
      .rpc();

    return tx;
  } catch (err) {
    console.error('On-chain rotation failed:', err);
    throw err;
  }
}

export async function fetchAllMembers(provider: AnchorProvider) {
  const program = new Program(idl as any, provider);
  try {
    // Fetch all MemberAccount instances from the blockchain
    const members = await program.account.memberAccount.all();
    return members.map(m => ({
      wallet: m.account.wallet.toString(),
      kycVerified: m.account.kycVerified,
      reputationScore: m.account.reputationScore,
      contributionCount: m.account.contributionCount,
      missedCount: m.account.missedCount,
      podsCompleted: m.account.podsCompleted
    })).sort((a, b) => b.reputationScore - a.reputationScore);
  } catch (err) {
    console.error('Fetch members failed:', err);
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
        protocol_treasury: PROTOCOL_TREASURY,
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

  const hashArray = Array.from(new Uint8Array(identityHash).slice(0, 32));
  while (hashArray.length < 32) hashArray.push(0);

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

export async function slashMemberOnChain(provider: AnchorProvider, podAddress: string, memberWallet: string) {
  const program = new Program(idl as any, provider);
  const podPubkey = new PublicKey(podAddress);
  const memberPubkey = new PublicKey(memberWallet);

  const [memberAccount] = PublicKey.findProgramAddressSync(
    [Buffer.from('member'), memberPubkey.toBuffer()],
    program.programId
  );

  try {
    const tx = await program.methods
      .slashMember()
      .accounts({
        caller: provider.wallet.publicKey,
        podAccount: podPubkey,
        memberAccount,
      })
      .rpc();

    return tx;
  } catch (err) {
    console.error('On-chain slashing failed:', err);
    throw err;
  }
}
