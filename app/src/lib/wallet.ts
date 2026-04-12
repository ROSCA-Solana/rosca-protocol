import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol';
import { Connection, clusterApiUrl, PublicKey } from '@solana/web3.js';

// The 2026 Standard Identity
const APP_IDENTITY = {
  name: 'Rosca Protocol',
  uri: 'https://rosca.finance',
  icon: 'https://solana.com/favicon.ico',
};

export const ADMIN_WALLETS = [
  '8Dhqcd2a1GW4CKHwGLsqARqyXAozD3Y4riinDSEqrfCN',
  'FeeN33wmSuNCZAtMrHce9Hx3qdbQQDop5WMPZhreyr4S',
  'AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb'
];

export async function connectWallet(): Promise<string> {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    return await transact(async (wallet: any) => {
      const { accounts } = await wallet.authorize({
        cluster: 'devnet',
        identity: APP_IDENTITY,
      });
      return accounts[0].address;
    });
  }

  // 2026 Desktop standard: Support multiple injected providers
  const provider = (window as any).solana || (window as any).phantom?.solana || (window as any).solflare?.solana;
  
  if (!provider) {
    window.open('https://phantom.app/', '_blank');
    throw new Error('No Solana wallet detected. Please install Phantom or Solflare.');
  }

  try {
    const resp = await provider.connect();
    return resp.publicKey.toString();
  } catch (err) {
    console.error('Connection failed', err);
    throw err;
  }
}

export async function disconnectWallet(): Promise<void> {
  const provider = (window as any).solana || (window as any).phantom?.solana || (window as any).solflare?.solana;
  if (provider?.disconnect) {
    await provider.disconnect();
  }
  console.log('Elite Wallet Disconnected');
}

export function isAuthorizedAdmin(address: string | null): boolean {
  if (!address) return false;
  return ADMIN_WALLETS.includes(address);
}

export const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
