import { cn } from '../../lib/utils';

export function SlotGrid({ slots, occupiedCount }: { slots: number, occupiedCount: number }) {
  return `
    <div class="space-y-6">
      <div class="flex justify-between items-center px-2">
        <h4 class="text-xs text-white/40 uppercase font-black tracking-widest">Payout Slots</h4>
        <span class="text-[10px] text-emerald-400 font-bold">${occupiedCount}/${slots} Occupied</span>
      </div>

      <div class="grid grid-cols-5 gap-3">
        ${Array(slots).fill(0).map((_, i) => {
          const isOccupied = i < occupiedCount;
          return `
            <div class="${cn(
              "aspect-square rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer group hover:scale-[1.05]",
              isOccupied 
                ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400" 
                : "bg-white/5 border-white/10 text-white/40 hover:border-emerald-500/40 hover:text-white"
            )}">
              <div class="text-[10px] font-black opacity-40 mb-1">${i + 1}</div>
              ${isOccupied 
                ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>` 
                : `<div class="text-[10px] font-bold">JOIN</div>`
              }
            </div>
          `;
        }).join('')}
      </div>
      
      <p class="text-[10px] text-white/20 leading-relaxed italic">
        * Select an available slot to determine your payout round. Earlier slots require consistent reputation scores.
      </p>
    </div>
  `;
}
