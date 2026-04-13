import { cn } from '../../lib/utils';

export interface MemberRank {
  wallet: string;
  kycVerified: boolean;
  reputationScore: number;
  contributionCount: number;
  missedCount: number;
  podsCompleted: number;
}

export function Leaderboard({ members }: { members: MemberRank[] }) {
  return `
    <div class="space-y-12 py-10 animate-in fade-in duration-700">
      <header class="flex justify-between items-end">
        <div>
          <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Protocol Elites</h1>
          <p class="text-white/40">The most reliable members across the ROSCA rotation network.</p>
        </div>
        <div class="px-6 py-2 rounded-2xl glass border-white/5 flex items-center gap-4">
           <div class="text-[10px] text-white/20 uppercase font-black uppercase tracking-widest">Global Network</div>
           <div class="text-xl font-bold text-white">${members.length} MEMBERS</div>
        </div>
      </header>

      <div class="glass rounded-[48px] border-white/5 overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-white/[0.02] border-b border-white/5">
              <th class="px-8 py-6 text-[10px] text-white/20 uppercase font-black tracking-widest">Rank</th>
              <th class="px-8 py-6 text-[10px] text-white/20 uppercase font-black tracking-widest">Member Identity</th>
              <th class="px-8 py-6 text-[10px] text-white/20 uppercase font-black tracking-widest">Reputation</th>
              <th class="px-8 py-6 text-[10px] text-white/20 uppercase font-black tracking-widest text-right">Activity</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/[0.02]">
            ${members.length === 0 ? `
              <tr>
                <td colspan="4" class="px-8 py-20 text-center text-white/20 font-bold uppercase tracking-widest">Initialising Network Data...</td>
              </tr>
            ` : members.map((m, i) => `
              <tr class="group hover:bg-white/[0.01] transition-all">
                <td class="px-8 py-8">
                  <div class="${cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center font-bold font-outfit text-xl",
                    i === 0 ? "bg-gold-500/20 text-gold-500 border border-gold-500/20" :
                    i === 1 ? "bg-slate-300/20 text-slate-300 border border-slate-300/20" :
                    i === 2 ? "bg-orange-400/20 text-orange-400 border border-orange-400/20" :
                    "text-white/20"
                  )}">
                    ${i + 1}
                  </div>
                </td>
                <td class="px-8 py-8">
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-500/20 to-transparent flex items-center justify-center">
                       <div class="w-8 h-8 rounded-full bg-[#020617] flex items-center justify-center font-bold text-[10px] text-white/40">
                          ${m.wallet.slice(0, 2)}
                       </div>
                    </div>
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-bold text-white group-hover:text-emerald-400 transition-colors">${m.wallet.slice(0, 6)}...${m.wallet.slice(-6)}</span>
                        ${m.kycVerified ? `
                          <svg class="text-emerald-500" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                        ` : ''}
                      </div>
                      <span class="text-[9px] text-white/20 uppercase tracking-widest font-black">${m.podsCompleted} Pods Completed</span>
                    </div>
                  </div>
                </td>
                <td class="px-8 py-8">
                   <div class="flex items-center gap-4">
                      <div class="flex-1 max-w-[120px] h-1.5 bg-white/5 rounded-full overflow-hidden">
                         <div class="h-full bg-emerald-500 group-hover:bg-emerald-400 transition-all shadow-[0_0_10px_rgba(16,185,129,0.3)]" style="width: ${m.reputationScore}%"></div>
                      </div>
                      <span class="text-lg font-black font-outfit text-white">${m.reputationScore}</span>
                   </div>
                </td>
                <td class="px-8 py-8 text-right">
                   <div class="inline-flex flex-col items-end">
                      <div class="text-xs font-bold text-white">${m.contributionCount} Contributions</div>
                      <div class="text-[9px] text-red-400 uppercase font-black">${m.missedCount} Missed</div>
                   </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Hero Insight -->
      <div class="glass p-12 rounded-[48px] border-white/5 bg-gradient-to-br from-gold-500/[0.03] to-transparent flex items-center justify-between">
         <div class="max-w-xl">
           <h3 class="text-3xl font-black font-outfit uppercase tracking-tighter text-white mb-4">Elite Governance</h3>
           <p class="text-white/40 leading-relaxed italic">
             Members with a Reputation Score > 90 gain priority access to high-yield Alpha pods and protocol-level voting weight.
           </p>
         </div>
         <div class="w-24 h-24 rounded-full border border-gold-500/20 bg-gold-500/5 flex items-center justify-center text-gold-500 animate-pulse">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
         </div>
      </div>
    </div>
  `;
}
