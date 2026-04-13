import { cn } from '../../lib/utils';

export function YieldStats({ yieldEarned, isEnabled }: { yieldEarned: string, isEnabled: boolean }) {
  return `
    <div class="glass p-8 rounded-[40px] border-white/5 bg-gradient-to-br from-emerald-500/[0.03] to-transparent animate-in zoom-in duration-500">
       <div class="flex items-center justify-between mb-8">
          <div>
            <div class="text-[10px] text-white/20 uppercase font-black tracking-widest mb-1 font-mono">Vault Performance</div>
            <h3 class="text-2xl font-black font-outfit uppercase tracking-tighter">Yield Monitoring</h3>
          </div>
          <div class="px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 flex items-center gap-2">
             <div class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
             <span class="text-[10px] text-emerald-500 font-black uppercase">Live Accrual</span>
          </div>
       </div>

       <div class="grid grid-cols-2 gap-8 mb-8">
          <div class="space-y-1">
             <div class="text-[9px] text-white/20 uppercase font-black uppercase">Total Accrued</div>
             <div class="text-3xl font-black font-outfit text-white tabular-nums">${yieldEarned} <span class="text-xs text-white/20">USDC</span></div>
          </div>
          <div class="space-y-1">
             <div class="text-[9px] text-white/20 uppercase font-black uppercase">Projected APY</div>
             <div class="text-3xl font-black font-outfit text-emerald-400 tabular-nums">7.42%</div>
          </div>
       </div>

       <div class="p-6 rounded-[24px] bg-white/[0.02] border border-white/5 flex items-center justify-between group hover:border-white/10 transition-all">
          <div class="flex items-center gap-4">
             <div class="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center grayscale group-hover:grayscale-0 transition-all">
                <img src="https://kamino.finance/favicon.ico" class="w-5 h-5 opacity-40 group-hover:opacity-100" />
             </div>
             <div>
                <div class="text-xs font-bold text-white">Kamino Liquidity Hub</div>
                <div class="text-[9px] text-white/20 uppercase font-black">Active Deployment</div>
             </div>
          </div>
          <div class="text-right">
             <div class="text-[10px] text-white/20 uppercase font-black">Utilization</div>
             <div class="text-xs font-bold text-white">100% Locked</div>
          </div>
       </div>

       ${!isEnabled ? `
         <div class="mt-6 p-4 rounded-2xl bg-gold-500/5 border border-gold-500/10 text-center">
            <span class="text-[9px] text-gold-500/60 uppercase font-black italic">Yield is manually disabled for this private rotation.</span>
         </div>
       ` : ''}
    </div>
  `;
}
