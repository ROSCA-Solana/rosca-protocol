import { cn } from '../../lib/utils';

interface CardProps {
  content: string;
  className?: string;
  variant?: 'default' | 'emerald' | 'gold';
  hoverable?: boolean;
}

export function GlassCard({ content, className, variant = 'default', hoverable = false }: CardProps) {
  const variants = {
    default: 'glass',
    emerald: 'glass-emerald',
    gold: 'bg-gold-500/10 backdrop-blur-xl border border-gold-500/20 shadow-2xl',
  };

  return `
    <div class="${cn(
      "rounded-3xl p-6 transition-all duration-300",
      variants[variant],
      hoverable && "hover:border-white/20 hover:scale-[1.01] cursor-pointer",
      className
    )}">
      ${content}
    </div>
  `;
}
