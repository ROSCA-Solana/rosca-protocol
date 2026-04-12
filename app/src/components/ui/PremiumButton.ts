import { cn } from '../../lib/utils';

export function PremiumButton({ label, id, variant = 'primary', className }: { label: string, id: string, variant?: string, className?: string }) {
  const variants: any = {
    primary: 'bg-gradient-to-r from-gold-600 to-gold-400 text-white shadow-lg shadow-gold-600/20',
    secondary: 'glass-emerald text-emerald-100',
    outline: 'border border-gold-500/30 text-gold-400 hover:bg-gold-500/5',
  };

  return `
    <button id="${id}" class="${cn(
      "px-6 py-3 rounded-xl font-bold transition-all duration-300 active:scale-95 hover:scale-[1.02] cursor-pointer",
      variants[variant],
      className
    )}">
      ${label}
    </button>
  `;
}
