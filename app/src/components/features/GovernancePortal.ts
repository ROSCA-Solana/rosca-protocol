import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export function GovernancePortal({ isAdmin }: { isAdmin: boolean }) {
  const proposals = [
    { id: 'GP-001', title: 'Expand Max Members to 100', status: 'Active', votes: '4.2M / 10M', description: 'Requesting a protocol-level parameter update to allow larger savings circles.' },
    { id: 'GP-002', title: 'Integrate Kamino JitoSOL Vault', status: 'Passed', votes: '8.1M / 10M', description: 'Enable liquid staking yield for idle pod funds.' },
  ];

  return `
    <div class="space-y-12 py-10 animate-in fade-in duration-700">
      <header class="flex justify-between items-end">
        <div>
          <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Protocol Governance</h1>
          <p class="text-white/40">Secure the rotation. Manage disputes, slashing, and protocol parameters.</p>
        </div>
        <div class="flex gap-4">
           ${PremiumButton({ id: 'gov-refresh', label: 'Scan Disputes', variant: 'outline', className: 'h-12' })}
        </div>
      </header>

      <div class="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <!-- Treasury Analytics -->
        <div class="xl:col-span-2 glass p-10 rounded-[48px] border-white/5 bg-gradient-to-br from-emerald-500/[0.03] to-transparent">
           <div class="flex justify-between items-center mb-10">
              <h3 class="text-2xl font-bold font-outfit uppercase tracking-tight">Protocol Treasury</h3>
              <div class="px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-black uppercase tracking-widest">On-chain Proof</div>
           </div>
           
           <div class="grid grid-cols-2 gap-12">
              <div class="space-y-2">
                 <div class="text-[10px] text-white/20 uppercase font-black tracking-widest leading-none mb-1">Total Vault Balance</div>
                 <div class="text-6xl font-black font-outfit text-white leading-none">$2,410,205</div>
                 <div class="text-xs text-emerald-400 font-bold">+1.2% this epoch</div>
              </div>
              <div class="space-y-2">
                 <div class="text-[10px] text-white/20 uppercase font-black tracking-widest leading-none mb-1">Operational Reserve</div>
                 <div class="text-6xl font-black font-outfit text-white/40 leading-none">$140,500</div>
              </div>
           </div>

           <div class="mt-12 pt-12 border-t border-white/5 grid grid-cols-3 gap-8">
              ${['Active Pods', 'Yield Generated', 'Total Slashed'].map((l, i) => `
                <div class="space-y-2">
                   <div class="text-[10px] text-white/20 uppercase font-black">${l}</div>
                   <div class="text-2xl font-bold text-white">${i === 0 ? '142' : i === 1 ? '$12,402' : '4'}</div>
                </div>
              `).join('')}
           </div>
        </div>

        <!-- System Controls -->
        <div class="glass p-10 rounded-[48px] border-gold-500/10 bg-gradient-to-br from-gold-500/[0.03] to-transparent space-y-8">
           <h3 class="text-2xl font-bold font-outfit uppercase tracking-tight text-gold-500">Node Maintenance</h3>
           <p class="text-sm text-white/30 italic">Emergency triggers for protocol-level maintenance and dispute resolution.</p>
           
           <div class="space-y-4">
              <button class="w-full h-16 glass rounded-2xl border-white/5 flex items-center px-6 gap-4 hover:border-gold-500/40 transition-all group">
                 <div class="w-10 h-10 rounded-xl bg-gold-500/10 flex items-center justify-center text-gold-500 group-hover:scale-110 transition-transform">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                 </div>
                 <div class="text-left font-bold text-sm text-white">Trigger Rotation</div>
              </button>
              <button class="w-full h-16 glass rounded-2xl border-white/5 flex items-center px-6 gap-4 hover:border-red-500/40 transition-all group">
                 <div class="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500 group-hover:scale-110 transition-transform">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                 </div>
                 <div class="text-left font-bold text-sm text-white">Pause Protocol</div>
              </button>
           </div>

           <div class="p-4 rounded-xl bg-red-500/5 border border-red-500/10">
              <div class="text-[9px] text-red-400 uppercase font-black mb-1">Alert</div>
              <p class="text-[10px] text-red-400/60 font-bold italic">Only Authorized Admin keys can execute these triggers. All actions are logged on-chain.</p>
           </div>
        </div>
      </div>

      <!-- Voting Section -->
      <section class="space-y-8">
         <h3 class="text-3xl font-black font-outfit uppercase tracking-tighter">Active Proposals</h3>
         <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            ${proposals.map(p => `
               <div class="glass p-8 rounded-[32px] border-white/5 hover:border-emerald-500/20 transition-all group">
                  <div class="flex justify-between items-start mb-6">
                     <div>
                        <div class="text-[10px] text-emerald-500 uppercase font-black mb-1">${p.status}</div>
                        <h4 class="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">${p.title}</h4>
                     </div>
                     <span class="text-xs font-mono text-white/20">${p.id}</span>
                  </div>
                  <p class="text-sm text-white/40 mb-8 leading-relaxed">${p.description}</p>
                  <div class="flex items-center justify-between">
                     <div class="flex-1 h-2 bg-white/5 rounded-full overflow-hidden mr-6">
                        <div class="h-full bg-emerald-500" style="width: 45%"></div>
                     </div>
                     <div class="text-sm font-bold text-white">${p.votes}</div>
                  </div>
               </div>
            `).join('')}
         </div>
      </section>
    </div>
  `;
}
