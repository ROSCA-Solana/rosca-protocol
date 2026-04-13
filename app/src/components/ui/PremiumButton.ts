import { cn } from '../../lib/utils';

export function PremiumButton({ label, id, variant = 'primary', className, extraAttrs = "" }: { label: string, id: string, variant?: string, className?: string, extraAttrs?: string }) {
  const variants: any = {
    primary: 'bg-emerald-500 text-[#020617] shadow-lg shadow-emerald-500/20',
    secondary: 'glass-emerald text-emerald-100',
    outline: 'border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/5',
  };

  return `
    <button id="${id}" ${extraAttrs} class="${cn(
      "px-6 py-3 rounded-xl font-bold transition-all duration-300 active:scale-95 hover:scale-[1.02] cursor-pointer relative z-50",
      variants[variant],
      className
    )}">
      ${label}
    </button>
  `;
}
