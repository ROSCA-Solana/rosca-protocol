import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

interface PodCardProps {
  id: string;
  name: string;
  contributionAmount: number;
  memberCount: number;
  maxMembers: number;
  yieldEnabled: boolean;
  status: string;
}

export function PodCard({ name, contributionAmount, memberCount, maxMembers, yieldEnabled, status }: PodCardProps) {
  return `
    <div class="glass flex flex-col p-6 rounded-3xl hover:border-emerald-500/30 transition-all group">
      <div class="flex justify-between items-start mb-6">
        <span class="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-white/20 text-white/40">
          ${status}
        </span>
        ${yieldEnabled ? `
          <div class="text-[8px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
            YIELD ENABLED
          </div>
        ` : ''}
      </div>

      <h3 class="text-xl font-bold font-outfit mb-4 text-white group-hover:text-gold-400 transition-colors">
        ${name}
      </h3>

      <div class="space-y-3 mb-8 flex-grow">
        <div class="text-xs text-white/50">
          Contribution: <span class="text-white font-bold">${(contributionAmount / 1_000_000).toLocaleString()} USDC</span>
        </div>
        <div class="text-xs text-white/50">
          Members: <span class="text-white font-bold">${memberCount}/${maxMembers}</span>
        </div>
      </div>

      ${PremiumButton({ label: 'View Details', variant: 'secondary', size: 'sm', className: 'w-full' })}
    </div>
  `;
}
