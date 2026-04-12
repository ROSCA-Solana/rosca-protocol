import { cn } from '../../lib/utils';

export function StatCard({ label, value, trend, icon }: { label: string, value: string, trend?: string, icon?: string }) {
  return `
    <div class="glass p-8 rounded-3xl border-t border-white/10 group hover:border-emerald-500/30 transition-all duration-500">
      <div class="flex justify-between items-start mb-4">
        <div class="text-[10px] text-white/40 uppercase font-black tracking-widest">${label}</div>
        ${trend ? `<div class="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-1 rounded-md">${trend}</div>` : ''}
      </div>
      <div class="text-4xl font-black font-outfit text-white group-hover:text-gold-500 transition-colors">${value}</div>
      <div class="mt-4 h-1 w-12 bg-emerald-500/20 group-hover:w-full transition-all duration-700 rounded-full"></div>
    </div>
  `;
}
