"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, ShieldCheck, Users, Info, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { GlassCard } from "@/components/ui/GlassCard";
import { RotationRing } from "@/components/features/pods/RotationRing";
import { RotationList } from "@/components/features/pods/RotationList";
import { PodCard } from "@/components/features/pods/PodCard";
import { PremiumButton } from "@/components/ui/PremiumButton";

const DUMMY_PODS = [
  { id: "1", name: "Lagos Techies Savings", contributionAmount: 100_000_000, memberCount: 5, maxMembers: 10, yieldEnabled: true, status: "active" },
  { id: "2", name: "Solana Summer Circle", contributionAmount: 50_000_000, memberCount: 8, maxMembers: 8, yieldEnabled: true, status: "forming" },
  { id: "3", name: "Premium RoSCA v2", contributionAmount: 1000_000_000, memberCount: 12, maxMembers: 12, yieldEnabled: false, status: "active" },
];

const DUMMY_MEMBERS = [
  { publicKey: "2SL...kV43GE", reputation: 98 },
  { publicKey: "Adz...9x8Ea2", reputation: 85 },
  { publicKey: "F9x...2LpQx", reputation: 92 },
  { publicKey: "K7p...v8Bq1", reputation: 77 },
  { publicKey: "M1x...z9P0L", reputation: 89 },
];

export default function Dashboard() {
  const [viewConcept, setViewConcept] = useState<"ring" | "list">("ring");

  return (
    <div className="min-h-screen bg-black pb-32">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 pt-32">
        <header className="mb-12">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center space-x-4 mb-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-gold-500 p-0.5">
               <div className="w-full h-full rounded-[14px] bg-emerald-950 flex items-center justify-center font-black text-2xl text-white">
                 JD
               </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold font-outfit text-white">Welcome back, Jan</h1>
              <p className="text-emerald-500/60 font-medium">Reputation Score: <span className="text-gold-500">92/100</span></p>
            </div>
          </motion.div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Highlights */}
          <div className="lg:col-span-2 space-y-8">
            <GlassCard variant="emerald" className="relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                 <TrendingUp className="w-32 h-32 text-white" />
               </div>
               <div className="relative z-10">
                 <h3 className="text-sm font-black uppercase tracking-widest text-emerald-300/50 mb-1">Portfolio Value</h3>
                 <div className="text-5xl font-bold font-outfit text-white mb-2">$1,240.50</div>
                 <p className="text-emerald-400 text-sm flex items-center">
                   <ShieldCheck className="w-4 h-4 mr-1" />
                   Fully secured in smart contracts
                 </p>
               </div>
            </GlassCard>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold font-outfit text-white">Your Active Pods</h2>
                <PremiumButton variant="outline" size="sm">View All</PremiumButton>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {DUMMY_PODS.slice(0, 2).map((pod, idx) => (
                  <PodCard key={pod.id} {...pod} index={idx} />
                ))}
              </div>
            </section>
          </div>

          {/* Visualization Side */}
          <div className="space-y-8">
            <GlassCard className="flex flex-col h-full border-emerald-500/20">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center">
                  <h3 className="text-lg font-bold font-outfit text-white">Next Payout</h3>
                  <button className="ml-2 text-white/20 hover:text-white transition-colors">
                    <Info className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex bg-white/5 rounded-lg p-0.5">
                   <button 
                     onClick={() => setViewConcept("ring")}
                     className={cn("px-3 py-1 text-[10px] font-bold rounded-md transition-all", viewConcept === "ring" ? "bg-emerald-500 text-white" : "text-white/40")}
                   >
                     RING
                   </button>
                   <button 
                     onClick={() => setViewConcept("list")}
                     className={cn("px-3 py-1 text-[10px] font-bold rounded-md transition-all", viewConcept === "list" ? "bg-emerald-500 text-white" : "text-white/40")}
                   >
                     LIST
                   </button>
                </div>
              </div>

              <div className="flex-grow flex items-center justify-center min-h-[300px]">
                {viewConcept === "ring" ? (
                  <RotationRing 
                    members={DUMMY_MEMBERS} 
                    currentRound={1} 
                    totalRounds={5} 
                    contributionAmount={100_000_000}
                    className="w-full max-w-[280px]"
                  />
                ) : (
                  <RotationList 
                    members={DUMMY_MEMBERS}
                    currentRound={1}
                    totalRounds={5}
                    className="w-full"
                  />
                )}
              </div>

              <PremiumButton variant="primary" className="mt-8 w-full">
                Contribute USDC
              </PremiumButton>
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
}
