import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export function WalletMenu({ address, isOpen, onClose, onDisconnect }: { address: string, isOpen: boolean, onClose: () => void, onDisconnect: () => void }) {
  if (!isOpen) return '';

  return `
    <div id="wallet-menu-overlay" class="fixed inset-0 z-50"></div>
    <div class="absolute right-0 top-full mt-4 w-72 glass p-6 rounded-3xl border-white/10 shadow-2xl animate-in fade-in zoom-in-95 duration-200 z-[60]">
      <div class="flex flex-col items-center text-center space-y-4 mb-6 pt-2">
        <div class="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300 p-1">
          <div class="w-full h-full rounded-full bg-[#020617] flex items-center justify-center">
             <div class="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
             </div>
          </div>
        </div>
        <div>
          <div class="text-xs text-white/40 uppercase font-black mb-1 leading-none">KYC Verified</div>
          <div class="text-lg font-bold font-outfit text-white">Security Level 2</div>
        </div>
      </div>

      <div class="space-y-2">
        <a href="#profile" class="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-white/5 transition-all group">
          <div class="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40 group-hover:text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
          <span class="text-sm font-bold text-white/60 group-hover:text-white">My Profile</span>
        </a>
        
        <button id="menu-disconnect" class="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-red-500/10 transition-all group">
          <div class="w-8 h-8 rounded-lg bg-red-500/5 flex items-center justify-center text-red-500/40 group-hover:text-red-500">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
          </div>
          <span class="text-sm font-bold text-red-500/60 group-hover:text-red-500">Disconnect</span>
        </button>
      </div>
      
      <div class="mt-6 pt-4 border-t border-white/5">
        <div class="text-[9px] text-white/20 uppercase font-black text-center">${address}</div>
      </div>
    </div>
  `;
}
