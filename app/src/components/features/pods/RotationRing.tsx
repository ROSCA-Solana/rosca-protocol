"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Users, TrendingUp } from "lucide-react";

interface Member {
  publicKey: string;
  reputation: number;
}

interface RotationRingProps {
  members: Member[];
  currentRound: number;
  totalRounds: number;
  contributionAmount: number;
  className?: string;
}

export const RotationRing: React.FC<RotationRingProps> = ({
  members,
  currentRound,
  totalRounds,
  contributionAmount,
  className,
}) => {
  const radius = 120;
  const centerX = 150;
  const centerY = 150;

  // Calculate winner index (Round 0 = none, Round 1 = member 1, etc.)
  const winnerIndex = currentRound > 0 ? (currentRound - 1) % members.length : -1;

  const memberPositions = useMemo(() => {
    return members.map((_, i) => {
      const angle = (i / members.length) * 2 * Math.PI - Math.PI / 2;
      return {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
        angle: (i / members.length) * 360,
      };
    });
  }, [members.length]);

  return (
    <div className={className}>
      <svg viewBox="0 0 300 300" className="w-full h-full drop-shadow-2xl overflow-visible">
        {/* Background Track */}
        <circle
          cx={centerX}
          cy={centerY}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="20"
        />

        {/* Progress Arc */}
        <motion.circle
          cx={centerX}
          cy={centerY}
          r={radius}
          fill="none"
          stroke="url(#emerald-gradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(currentRound / totalRounds) * 2 * Math.PI * radius} 1000`}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: currentRound / totalRounds }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        />

        {/* Gradients */}
        <defs>
          <linearGradient id="emerald-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        {/* Member Nodes */}
        {memberPositions.map((pos, i) => (
          <g key={i}>
            <motion.circle
              cx={pos.x}
              cy={pos.y}
              r={16}
              className={i === winnerIndex ? "fill-gold-500" : "fill-emerald-900"}
              stroke={i === winnerIndex ? "white" : "rgba(255,255,255,0.2)"}
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.1 }}
            />
            {i === winnerIndex && (
              <motion.circle
                cx={pos.x}
                cy={pos.y}
                r={24}
                className="fill-none stroke-gold-500"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: [0.5, 0, 0.5], scale: [0.8, 1.5, 0.8] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            )}
            <text
              x={pos.x}
              y={pos.y + 1}
              textAnchor="middle"
              className="fill-white font-bold text-[8px]"
              alignmentBaseline="middle"
            >
              {i + 1}
            </text>
          </g>
        ))}

        {/* Center Text */}
        <foreignObject x={centerX - 60} y={centerY - 60} width="120" height="120">
          <div className="w-full h-full flex flex-col items-center justify-center text-center">
            <span className="text-[10px] text-white/40 uppercase font-black tracking-widest leading-none">
              Round
            </span>
            <span className="text-4xl font-bold font-outfit text-white">
              {currentRound}/{totalRounds}
            </span>
            <div className="mt-2 inline-flex items-center text-gold-500 font-bold text-[10px]">
              <TrendingUp className="w-3 h-3 mr-1" />
              {(contributionAmount / 1_000_000).toLocaleString()} <span className="text-[8px] ml-0.5">USDC</span>
            </div>
          </div>
        </foreignObject>
      </svg>
    </div>
  );
};
