import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

interface PodData {
  name: string;
  podId: string;
  contribution: string;
  cycle: string;
  members: string;
  status: 'Forming' | 'Active' | 'Completed';
}

export interface PodCardProps {
  pod: PodData;
}

export function PodCard({ pod }: PodCardProps) {
  return `
    <div class="glass p-8 rounded-[32px] border border-white/5 hover:border-emerald-500/20 transition-all group">
      <div class="flex justify-between items-start mb-8">
        <div>
          <h3 class="text-2xl font-bold font-outfit mb-1">${pod.name}</h3>
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full ${pod.status === 'Forming' ? 'bg-gold-500 animate-pulse' : 'bg-emerald-500'}"></span>
            <span class="text-[10px] text-white/40 uppercase font-black">${pod.status}</span>
          </div>
        </div>
        <div class="text-right">
          <div class="text-xl font-bold text-emerald-400">${pod.contribution}</div>
          <div class="text-[10px] text-white/40 uppercase font-black">${pod.cycle}</div>
        </div>
      </div>

      <div class="flex items-center justify-between pt-6 border-t border-white/5">
        <div class="flex -space-x-2">
           ${Array(3).fill(0).map((_, i) => `
             <div class="w-8 h-8 rounded-full border-2 border-[#020617] bg-white/10 flex items-center justify-center text-[10px] font-bold">U${i}</div>
           `).join('')}
           <div class="w-8 h-8 rounded-full border-2 border-[#020617] bg-emerald-500/10 flex items-center justify-center text-[10px] font-bold text-emerald-400">+${parseInt(pod.members.split('/')[1]) - 3}</div>
        </div>
        <div class="text-xs font-bold text-white/60">${pod.members} Joined</div>
      </div>

      <div class="mt-8 opacity-100 transition-all duration-300">
        ${PremiumButton({ 
          id: `join-${pod.podId}`, 
          label: 'View Details', 
          variant: 'outline', 
          className: 'w-full',
          extraAttrs: `data-pod-id="${pod.podId}" data-clickable="true"` 
        })}
      </div>
    </div>
  `;
}
