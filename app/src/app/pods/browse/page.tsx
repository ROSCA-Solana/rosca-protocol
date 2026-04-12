"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Search, Filter, Grid, List as ListIcon } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { PodCard } from "@/components/features/pods/PodCard";
import { PremiumButton } from "@/components/ui/PremiumButton";

const BROWSE_PODS = [
  { id: "1", name: "Lagos Techies Savings", contributionAmount: 100_000_000, memberCount: 5, maxMembers: 10, yieldEnabled: true, status: "active" },
  { id: "2", name: "Solana Summer Circle", contributionAmount: 50_000_000, memberCount: 8, maxMembers: 8, yieldEnabled: true, status: "forming" },
  { id: "3", name: "Premium RoSCA v2", contributionAmount: 1000_000_000, memberCount: 12, maxMembers: 12, yieldEnabled: false, status: "active" },
  { id: "4", name: "Accra Founders Fund", contributionAmount: 250_000_000, memberCount: 3, maxMembers: 6, yieldEnabled: true, status: "forming" },
  { id: "5", name: "Nairobi Devs Group", contributionAmount: 75_000_000, memberCount: 5, maxMembers: 5, yieldEnabled: false, status: "completed" },
  { id: "6", name: "DeFi Yield Hunters", contributionAmount: 500_000_000, memberCount: 15, maxMembers: 20, yieldEnabled: true, status: "active" },
];

export default function PodBrowse() {
  const [search, setSearch] = useState("");

  const filteredPods = BROWSE_PODS.filter(pod => 
    pod.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-black pb-32">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 pt-32">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-bold font-outfit text-white mb-2 tracking-tight">Browse Pods</h1>
            <p className="text-emerald-500/60 font-medium">Join a savings circle and secure your financial future.</p>
          </div>
          
          <div className="flex items-center space-x-3">
             <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 group-focus-within:text-gold-500 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search pods..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-white/5 border border-white/5 rounded-2xl pl-12 pr-6 py-3 text-white focus:outline-none focus:ring-2 focus:ring-gold-500/50 focus:border-gold-500 transition-all w-full md:w-64 lg:w-80"
                />
             </div>
             <button className="p-3 bg-white/5 border border-white/5 rounded-2xl text-white/60 hover:text-white transition-all">
                <Filter className="w-5 h-5" />
             </button>
          </div>
        </div>

        {filteredPods.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPods.map((pod, idx) => (
              <PodCard key={pod.id} {...pod} index={idx} />
            ))}
          </div>
        ) : (
          <div className="text-center py-32 glass-emerald rounded-3xl">
             <Search className="w-16 h-16 text-white/10 mx-auto mb-4" />
             <h3 className="text-xl font-bold text-white mb-2">No pods found</h3>
             <p className="text-white/40 mb-8">Try adjusting your search or filters.</p>
             <PremiumButton variant="outline" onClick={() => setSearch("")}>Clear Search</PremiumButton>
          </div>
        )}
      </div>
    </div>
  );
}
