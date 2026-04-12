"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, User, Clock, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Member {
  publicKey: string;
  reputation: number;
}

interface RotationListProps {
  members: Member[];
  currentRound: number;
  totalRounds: number;
  className?: string;
}

export const RotationList: React.FC<RotationListProps> = ({
  members,
  currentRound,
  totalRounds,
  className,
}) => {
  const winnerIndex = currentRound > 0 ? (currentRound - 1) % members.length : -1;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between mb-4 px-2">
        <h4 className="text-xs font-black uppercase tracking-widest text-emerald-500/60 flex items-center">
          <Clock className="w-3 h-3 mr-1" />
          Payout Timeline
        </h4>
        <span className="text-[10px] font-bold text-white/40">
          Round {currentRound} of {totalRounds}
        </span>
      </div>

      <div className="space-y-2">
        {members.map((member, i) => {
          const isWinner = i === winnerIndex;
          const isPast = i < winnerIndex;
          const isFuture = i > winnerIndex;

          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                "group relative flex items-center p-4 rounded-2xl transition-all duration-300 border",
                isWinner 
                  ? "bg-gold-500/10 border-gold-500/30 shadow-lg shadow-gold-500/5 shadow-[inset_0_0_20px_rgba(245,158,11,0.05)]" 
                  : "bg-white/5 border-white/5",
                isPast && "opacity-40"
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center mr-4 shrink-0 transition-colors",
                isWinner ? "bg-gold-500 text-white" : "bg-emerald-950 text-emerald-500"
              )}>
                {isWinner ? <Crown className="w-5 h-5" /> : <User className="w-5 h-5" />}
              </div>

              <div className="flex-grow min-w-0">
                <div className="flex items-center">
                  <span className={cn(
                    "font-bold font-outfit truncate",
                    isWinner ? "text-gold-400" : "text-white"
                  )}>
                    Slot #{i + 1}
                  </span>
                  {isPast && <CheckCircle2 className="w-3 h-3 ml-2 text-emerald-500" />}
                </div>
                <div className="text-[10px] text-white/40 font-medium truncate">
                  {member.publicKey}
                </div>
              </div>

              {isWinner && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <span className="px-2 py-1 rounded-md bg-gold-500 text-white text-[8px] font-black uppercase tracking-tighter shadow-sm">
                    Winning Round
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
