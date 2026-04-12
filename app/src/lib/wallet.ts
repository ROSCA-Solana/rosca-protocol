import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol';
import { Connection, clusterApiUrl } from '@solana/web3.js';

export interface WalletState {
  publicKey: string | null;
  isConnected: boolean;
}

const APP_IDENTITY = {
  name: 'Rosca Protocol',
  uri: 'https://rosca.finance', // Placeholder
  icon: 'https://solana.com/favicon.ico', // Placeholder
};

export const ADMIN_WALLETS = [
  '8Dhqcd2a1GW4CKHwGLsqARqyXAozD3Y4riinDSEqrfCN',
  'FeeN33wmSuNCZAtMrHce9Hx3qdbQQDop5WMPZhreyr4S',
  'AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb'
];

export function isAuthorizedAdmin(address: string | null): boolean {
  if (!address) return false;
  return ADMIN_WALLETS.includes(address);
}

export async function connectWallet(): Promise<string> {
  // 1. Check for Mobile (MWA)
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    try {
      return await transact(async (wallet: any) => {
        const { accounts } = await wallet.authorize({
          cluster: 'devnet',
          identity: APP_IDENTITY,
        });
        return accounts[0].address;
      });
    } catch (err) {
      console.error('MWA connection failed', err);
      throw err;
    }
  }

  // 2. Desktop (Injected Providers)
  const provider = (window as any).solana || (window as any).phantom?.solana;
  
  if (!provider) {
    window.open('https://phantom.app/', '_blank');
    throw new Error('Wallet not found. Please install Phantom.');
  }

  try {
    const resp = await provider.connect();
    return resp.publicKey.toString();
  } catch (err) {
    console.error('Desktop connection failed', err);
    throw err;
  }
}

export async function disconnectWallet(): Promise<void> {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  
  if (!isMobile) {
    const provider = (window as any).solana || (window as any).phantom?.solana;
    if (provider?.disconnect) {
      await provider.disconnect();
    }
  }
  
  // Clear any local session state if needed
  console.log('Wallet disconnected');
}

export function getProvider() {
  if ('solana' in window) {
    return (window as any).solana;
  }
  return null;
}
