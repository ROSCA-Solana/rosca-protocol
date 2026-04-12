import React from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "emerald" | "gold";
  hoverable?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className,
  variant = "default",
  hoverable = false,
}) => {
  const variants = {
    default: "glass",
    emerald: "glass-emerald",
    gold: "bg-gold-500/10 backdrop-blur-xl border border-gold-500/20 shadow-2xl",
  };

  return (
    <div
      className={cn(
        "rounded-3xl p-6 transition-all duration-300",
        variants[variant],
        hoverable && "hover:border-white/20 hover:scale-[1.01] cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
};
