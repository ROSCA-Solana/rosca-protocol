import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol';
import { Connection, clusterApiUrl } from '@solana/web3.js';

const APP_IDENTITY = {
  name: 'Rosca Protocol',
  uri: 'https://rosca.finance',
  icon: 'https://solana.com/favicon.ico',
};

const STORAGE_KEY = 'rosca_preferred_wallet';
const MWA_AUTH_TOKEN_KEY = 'rosca_mwa_auth_token';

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
  isStandard?: boolean;
}

export function isMobile(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.innerWidth <= 768 && 'ontouchstart' in window);
}

/**
 * Aggressive Discovery Scanner (2026 Elite Version)
 * Scans Standard Registry + Every known legacy injection path.
 */
export function getDetectedWallets(): DetectedWallet[] {
  const wallets: Map<string, DetectedWallet> = new Map();
  const w = window as any;

  console.group('🔍 ROSCA Wallet Discovery');

  // 1. Modern 'Wallet Standard' Registry (window.solana?.wallets)
  if (w.solana?.wallets && Array.isArray(w.solana.wallets)) {
    w.solana.wallets.forEach((wallet: any) => {
      const id = wallet.name.toLowerCase().replace(/\s+/g, '-');
      console.log(`[Standard] Found: ${wallet.name}`);
      wallets.set(id, {
        id,
        name: wallet.name,
        icon: wallet.icon || 'https://solana.com/favicon.ico',
        adapter: wallet,
        isStandard: true
      });
    });
  }

  // 2. High-Compatibility Scanning for all known Solana Extensions
  // Using jsDelivr for SVGs to bypass GitHub MIME type blocking
  const knownProviders = [
    { id: 'phantom', name: 'Phantom', key: 'phantom', icon: 'https://cdn.jsdelivr.net/gh/solana-labs/wallet-adapter@master/packages/wallets/phantom/src/phantom.svg' },
    { id: 'solflare', name: 'Solflare', key: 'solflare', icon: 'https://cdn.jsdelivr.net/gh/solana-labs/wallet-adapter@master/packages/wallets/solflare/src/solflare.svg' },
    { id: 'backpack', name: 'Backpack', key: 'backpack', icon: 'https://backpack.app/favicon.ico' },
    { id: 'trust', name: 'Trust Wallet', key: 'trustwallet', icon: 'https://trustwallet.com/favicon.ico' },
    { id: 'glow', name: 'Glow', key: 'glow', icon: 'https://glow.app/favicon.ico' },
    { id: 'brave', name: 'Brave Wallet', key: 'braveSolana', icon: 'https://brave.com/favicon.ico' },
    { id: 'okx', name: 'OKX Wallet', key: 'okxwallet', icon: 'https://static.okx.com/cdn/assets/imgs/221/9E4C4B52C32D2833.png' }
  ];

  knownProviders.forEach(p => {
    // Check direct window property (e.g. window.solflare)
    const provider = w[p.key]?.solana || w[p.key];
    if (provider && (provider.isPhantom || provider.isSolflare || provider.connect) && !wallets.has(p.id)) {
      console.log(`[Legacy/Injected] Found: ${p.name}`);
      wallets.set(p.id, {
        id: p.id,
        name: p.name,
        icon: p.icon,
        adapter: provider
      });
    }
  });

  // 3. The fallback for window.solana
  if (w.solana && !wallets.has('injected') && wallets.size === 0) {
    console.log('[Fallback] Found generic window.solana');
    wallets.set('injected', {
      id: 'injected',
      name: 'Browser Wallet',
      icon: 'https://solana.com/favicon.ico',
      adapter: w.solana
    });
  }

  console.groupEnd();
  return Array.from(wallets.values());
}

export async function connectToWallet(id: string, isAuto = false): Promise<string> {
  if (isMobile()) {
    return await transact(async (wallet: any) => {
      const authToken = localStorage.getItem(MWA_AUTH_TOKEN_KEY);
      
      // Try reauthorizing first if we have a token
      if (authToken) {
        try {
          const { accounts, auth_token } = await wallet.reauthorize({ 
            auth_token: authToken,
            identity: APP_IDENTITY 
          });
          const addr = accounts?.[0]?.address;
          if (addr) {
            localStorage.setItem(MWA_AUTH_TOKEN_KEY, auth_token);
            localStorage.setItem(STORAGE_KEY, 'mwa');
            return addr;
          }
        } catch (e) {
          console.warn('[MWA] Reauthorize failed, falling back to authorize');
        }
      }

      // Fallback or Initial Authorization
      const { accounts, auth_token } = await wallet.authorize({ 
        cluster: 'devnet', 
        identity: APP_IDENTITY 
      });
      const addr = accounts?.[0]?.address;
      if (!addr) throw new Error('No accounts found');
      
      localStorage.setItem(MWA_AUTH_TOKEN_KEY, auth_token);
      localStorage.setItem(STORAGE_KEY, 'mwa');
      return addr;
    });
  }

  const wallets = getDetectedWallets();
  const target = wallets.find(w => w.id === id);

  if (!target) {
    if (isAuto) throw new Error('Refresh failed');
    throw new Error(`${id} wallet not detected.`);
  }

  try {
    let publicKey: string | null = null;
    if (target.isStandard && typeof target.adapter.connect === 'function') {
      await target.adapter.connect();
      publicKey = target.adapter.publicKey?.toString() || null;
    } else {
      const resp = await target.adapter.connect();
      // Phantom/Solflare standard response usually contains publicKey
      publicKey = resp?.publicKey?.toString() || target.adapter.publicKey?.toString() || null;
    }

    if (!publicKey) {
      throw new Error('Could not retrieve public key from wallet');
    }

    localStorage.setItem(STORAGE_KEY, id);
    return publicKey;
  } catch (err: any) {
    if (err.message?.includes('User rejected')) throw new Error('Connection cancelled.');
    throw err;
  }
}

export async function getSavedWalletId(): Promise<string | null> {
  return localStorage.getItem(STORAGE_KEY);
}

export async function disconnectWallet(): Promise<void> {
  const wallets = getDetectedWallets();
  for (const w of wallets) {
    if (w.adapter?.disconnect) {
      try { await w.adapter.disconnect(); } catch (e) {}
    }
  }
  localStorage.removeItem(STORAGE_KEY);
}

export function isAuthorizedAdmin(address: string | null): boolean {
  return !!address && ADMIN_WALLETS.includes(address);
}

export const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
