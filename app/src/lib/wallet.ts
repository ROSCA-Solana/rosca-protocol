import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol';
import { Connection, clusterApiUrl } from '@solana/web3.js';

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

export interface DetectedWallet {
  id: string;
  name: string;
  icon: string;
  adapter: any;
}

export function isMobile(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.innerWidth <= 768 && 'ontouchstart' in window);
}

export function getDetectedWallets(): DetectedWallet[] {
  const wallets: DetectedWallet[] = [];
  const w = window as any;

  if (w.phantom?.solana) wallets.push({ id: 'phantom', name: 'Phantom', icon: 'https://phantom.app/favicon.ico', adapter: w.phantom.solana });
  if (w.solflare?.solana) wallets.push({ id: 'solflare', name: 'Solflare', icon: 'https://solflare.com/favicon.ico', adapter: w.solflare.solana });
  if (w.trustwallet?.solana) wallets.push({ id: 'trust', name: 'Trust Wallet', icon: 'https://trustwallet.com/favicon.ico', adapter: w.trustwallet.solana });
  if (w.backpack?.solana) wallets.push({ id: 'backpack', name: 'Backpack', icon: 'https://backpack.app/favicon.ico', adapter: w.backpack.solana });
  
  // Standard Injected
  if (w.solana && !wallets.find(x => x.adapter === w.solana)) {
    wallets.push({ id: 'injected', name: 'Browser Wallet', icon: 'https://solana.com/favicon.ico', adapter: w.solana });
  }

  return wallets;
}

export async function connectToWallet(id: string): Promise<string> {
  // Mobile check using the new refined function to avoid Desktop MWA leaks
  if (isMobile()) {
    try {
      return await transact(async (wallet: any) => {
        const { accounts } = await wallet.authorize({ cluster: 'devnet', identity: APP_IDENTITY });
        return accounts[0].address;
      });
    } catch (err) {
      console.error('MWA Error', err);
      throw err;
    }
  }

  const wallets = getDetectedWallets();
  const target = wallets.find(w => w.id === id);

  if (!target) throw new Error(`${id} wallet not detected.`);

  try {
    const resp = await target.adapter.connect();
    return resp.publicKey.toString();
  } catch (err: any) {
    if (err.message?.includes('User rejected')) throw new Error('Connection cancelled by user.');
    throw err;
  }
}

export async function disconnectWallet(): Promise<void> {
  const wallets = getDetectedWallets();
  for (const w of wallets) {
    if (w.adapter?.disconnect) await w.adapter.disconnect();
  }
}

export function isAuthorizedAdmin(address: string | null): boolean {
  return !!address && ADMIN_WALLETS.includes(address);
}

export const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
