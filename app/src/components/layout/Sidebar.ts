import { cn } from '../../lib/utils';
import { isAuthorizedAdmin } from '../../lib/wallet';

export function Sidebar({ address }: { address: string | null }) {
  const menuItems = [
    { label: 'Explorer', id: 'home', icon: 'LayoutGrid' },
    { label: 'Browse Pods', id: 'browse', icon: 'Compass' },
    { label: 'My Activity', id: 'dashboard', icon: 'UserCircle' },
    { label: 'Leaderboard', id: 'leaderboard', icon: 'Medal' },
    { label: 'Governance', id: 'governance', icon: 'Cpu' },
  ];

  const adminItems = [
    { label: 'Control Center', id: 'admin-overview', icon: 'Shield' },
    { label: 'KYC Portal', id: 'admin-kyc', icon: 'Fingerprint' },
    { label: 'Governance', id: 'admin-pods', icon: 'Cpu' },
  ];

  const currentHash = window.location.hash.slice(1) || 'home';
  const isAdmin = isAuthorizedAdmin(address);

  return `
    <div class="flex items-center gap-3 mb-12">
      <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-gold-600 to-gold-400 flex items-center justify-center">
        <div class="w-6 h-6 border-2 border-white rounded-full"></div>
      </div>
      <span class="text-2xl font-black font-outfit uppercase tracking-tighter">Rosca</span>
    </div>

    <nav class="flex-1 space-y-8">
      <!-- User Menu -->
      <div class="space-y-1">
        ${menuItems.map(item => `
          <a href="#${item.id}" class="${cn(
            "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 font-bold group",
            currentHash === item.id ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-white/40 hover:text-white hover:bg-white/5"
          )}">
            <span class="w-2 h-2 rounded-full ${currentHash === item.id ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-transparent'}"></span>
            ${item.label}
          </a>
        `).join('')}
      </div>

      <!-- Admin Menu (Hidden if not authorized) -->
      ${isAdmin ? `
        <div class="space-y-2 pt-8 border-t border-white/5">
          <div class="px-4 text-[10px] text-white/20 uppercase font-black tracking-[0.2em] mb-4">Admin Control</div>
          ${adminItems.map(item => `
             <a href="#${item.id}" class="${cn(
              "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 font-bold group",
              currentHash === item.id ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-white/40 hover:text-white hover:bg-white/5"
            )}">
               <span class="w-2 h-2 rounded-full ${currentHash === item.id ? 'bg-emerald-400' : 'bg-transparent'}"></span>
               ${item.label}
             </a>
          `).join('')}
        </div>
      ` : ''}
    </nav>

    <div class="mt-auto pt-8 border-t border-white/5 space-y-4">
      <div class="p-4 glass rounded-2xl">
        <div class="text-[10px] text-white/40 uppercase font-black mb-1">Reputation Score</div>
        <div class="text-xl font-bold font-outfit text-white">78/100</div>
        <div class="mt-2 h-1 w-full bg-white/5 rounded-full overflow-hidden">
          <div class="h-full bg-emerald-500 w-[78%]"></div>
        </div>
      </div>
    </div>
  `;
}
