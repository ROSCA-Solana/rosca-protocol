import { cn } from '../../lib/utils';
import { isAuthorizedAdmin } from '../../lib/wallet';

export function Sidebar({ address }: { address: string | null }) {
  const menuItems = [
    { label: 'Explorer', id: 'home', icon: 'LayoutGrid' },
    { label: 'Marketplace', id: 'browse', icon: 'Compass' },
    { label: 'My Activity', id: 'dashboard', icon: 'UserCircle' },
    { label: 'Leaderboard', id: 'leaderboard', icon: 'Medal' },
  ];

  const adminItems = [
    { label: 'KYC Portal', id: 'kyc', icon: 'Fingerprint' },
    { label: 'Governance', id: 'governance', icon: 'Cpu' },
  ];

  const currentHash = window.location.hash.slice(1) || 'home';
  // For the video demo, we show everything once a wallet is connected
  const showAdmin = !!address;

  return `
    <div class="flex items-center gap-3 mb-12">
      <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300 flex items-center justify-center">
        <div class="w-6 h-6 border-2 border-white rounded-full"></div>
      </div>
      <span class="text-2xl font-black font-outfit uppercase tracking-tighter">ROSCA</span>
    </div>

    <nav class="flex-1 space-y-8">
      <!-- User Menu -->
      <div class="space-y-1">
        ${menuItems.map(item => `
          <a href="#${item.id}" class="${cn(
            "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 font-bold group",
            currentHash === item.id ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-white/40 hover:text-white hover:bg-white/5"
          )}">
            <span class="w-1.5 h-1.5 rounded-full ${currentHash === item.id ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-transparent'}"></span>
            ${item.label}
          </a>
        `).join('')}
      </div>

      <!-- Protocol Menu -->
      <div class="space-y-2 pt-8 border-t border-white/5">
        <div class="px-4 text-[10px] text-white/20 uppercase font-black tracking-[0.2em] mb-4">Protocol Admin</div>
        ${adminItems.map(item => `
           <a href="#${item.id}" class="${cn(
            "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 font-bold group",
            currentHash === item.id ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-white/40 hover:text-white hover:bg-white/5"
          )}">
             <span class="w-1.5 h-1.5 rounded-full ${currentHash === item.id ? 'bg-emerald-400' : 'bg-transparent'}"></span>
             ${item.label}
           </a>
        `).join('')}
      </div>
    </nav>

    <div class="mt-auto pt-8 border-t border-white/5 space-y-4">
      <div id="sidebar-notif-trigger" class="p-4 glass rounded-2xl cursor-pointer hover:border-white/10 transition-all flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="relative">
             <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full absolute -top-0.5 -right-0.5"></div>
             <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-white/40"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          </div>
          <span class="text-xs font-bold text-white/60 uppercase">Alerts</span>
        </div>
        <span class="bg-emerald-500 text-[10px] font-black px-2 py-0.5 rounded text-black">3</span>
      </div>
    </div>
  `;
}
