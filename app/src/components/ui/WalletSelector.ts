import { cn } from '../../lib/utils';
import { getDetectedWallets, isMobile } from '../../lib/wallet';

export function WalletSelector({ isOpen, onSelect, onClose }: { isOpen: boolean, onSelect: (id: string) => void, onClose: () => void }) {
  if (!isOpen) return '';

  const detected = getDetectedWallets();
  const mobile = isMobile();

  return `
    <div id="selector-overlay" class="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
      <div class="w-full max-w-sm glass p-8 rounded-[40px] border-white/10 shadow-3xl animate-in zoom-in-95 duration-300">
        <header class="flex justify-between items-center mb-8">
          <h2 class="text-2xl font-black font-outfit uppercase tracking-tighter text-white">Select Wallet</h2>
          <button id="close-selector" class="w-10 h-10 glass rounded-full flex items-center justify-center text-white/40 hover:text-white transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </header>

        <div class="space-y-3">
          ${mobile ? `
            <button id="wallet-mwa" class="w-full p-6 glass rounded-2xl flex items-center justify-between border-emerald-500/20 group hover:border-emerald-500 transition-all">
              <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <div class="text-left font-bold">Mobile Wallet</div>
              </div>
              <span class="text-[10px] text-white/20 uppercase font-black">MWA</span>
            </button>
          ` : `
            ${detected.length === 0 ? `
              <div class="p-8 text-center glass rounded-2xl">
                <p class="text-sm text-white/40 mb-4">No wallets detected in your browser.</p>
                <a href="https://phantom.app" target="_blank" class="text-xs font-bold text-emerald-400 hover:text-emerald-300">Install Phantom →</a>
              </div>
            ` : detected.map(w => `
              <button id="wallet-${w.id}" class="w-full p-4 glass rounded-2xl flex items-center gap-4 border-white/5 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all group">
                <img src="${w.icon}" class="w-10 h-10 rounded-xl object-contain overflow-hidden bg-white/5 p-2" alt="${w.name}" />
                <span class="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">${w.name}</span>
              </button>
            `).join('')}
          `}
        </div>

        <div class="mt-8 pt-6 border-t border-white/5 text-center px-4">
          <p class="text-[10px] text-white/20 leading-relaxed italic">
            * ROSCA protocol uses the 2026 Solana Standard for secure E2E encryption and trustless transactions.
          </p>
        </div>
      </div>
    </div>
  `;
}
