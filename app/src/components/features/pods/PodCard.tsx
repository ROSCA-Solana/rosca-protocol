"use client";

import React from "react";
import { motion } from "framer-motion";
import { Users, Shield, ArrowUpRight, Zap } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PremiumButton } from "@/components/ui/PremiumButton";

interface PodCardProps {
  id: string;
  name: string;
  contributionAmount: number;
  memberCount: number;
  maxMembers: number;
  yieldEnabled: boolean;
  status: string;
  index: number;
}

export const PodCard: React.FC<PodCardProps> = ({
  name,
  contributionAmount,
  memberCount,
  maxMembers,
  yieldEnabled,
  status,
  index,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hoverable className="h-full flex flex-col group border-white/5 hover:border-emerald-500/30">
        <div className="flex justify-between items-start mb-6">
          <StatusBadge status={status} />
          {yieldEnabled && (
            <div className="flex items-center text-[10px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
              <Zap className="w-3 h-3 mr-1 fill-emerald-400" />
              YIELD
            </div>
          )}
        </div>

        <h3 className="text-xl font-bold font-outfit mb-2 text-white group-hover:text-gold-400 transition-colors">
          {name}
        </h3>

        <div className="space-y-3 mb-8 flex-grow">
          <div className="flex items-center text-sm text-white/50">
            <Shield className="w-4 h-4 mr-2 text-emerald-500/60" />
            <span className="font-medium text-white/80 mr-1">
              {(contributionAmount / 1_000_000).toLocaleString()}
            </span> 
            USDC Contribution
          </div>
          <div className="flex items-center text-sm text-white/50">
            <Users className="w-4 h-4 mr-2 text-emerald-500/60" />
            <span className="font-medium text-white/80 mr-1">{memberCount}/{maxMembers}</span> 
            Members Joined
          </div>
        </div>

        <PremiumButton variant="secondary" size="sm" className="w-full group-hover:bg-emerald-500/20">
          View Details
          <ArrowUpRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </PremiumButton>
      </GlassCard>
    </motion.div>
  );
};
