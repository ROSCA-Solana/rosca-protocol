import React from "react";
import { cn } from "@/lib/utils";

type PodStatus = "forming" | "active" | "completed" | "disputed";

interface StatusBadgeProps {
  status: PodStatus | string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const statusConfig: Record<string, { label: string; color: string }> = {
    forming: { label: "Forming", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
    active: { label: "Active", color: "bg-gold-500/20 text-gold-400 border-gold-500/30" },
    completed: { label: "Completed", color: "bg-white/10 text-white border-white/20" },
    disputed: { label: "Disputed", color: "bg-rose-500/20 text-rose-400 border-rose-500/30 border-rose-500/50 animate-pulse" },
  };

  const config = statusConfig[status.toLowerCase()] || { label: status, color: "bg-white/5 text-white/60" };

  return (
    <span
      className={cn(
        "px-2.5 py-1 rounded-full text-[10px] uppercase font-black font-inter border leading-none tracking-widest",
        config.color,
        className
      )}
    >
      {config.label}
    </span>
  );
};
