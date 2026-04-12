"use client";

import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, TrendingUp, Users, Globe, Lock } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { PremiumButton } from "@/components/ui/PremiumButton";
import { GlassCard } from "@/components/ui/GlassCard";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black overflow-x-hidden">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center px-4 py-2 mb-8 text-[10px] font-black uppercase tracking-[0.2em] border rounded-full glass border-emerald-500/20 text-emerald-400">
            <span className="mr-2">✨</span> 
            The World's Safest Decentralized RoSCA
          </div>
          
          <h1 className="text-6xl md:text-8xl font-bold font-outfit mb-8 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/40 leading-tight">
            Banking on <br />
            <span className="text-gold-500 text-glow">Human Trust</span>
          </h1>
          
          <p className="max-w-2xl mx-auto text-lg md:text-xl text-white/50 mb-12 leading-relaxed font-medium">
            Join a transparent, yield-bearing savings circle on Solana. 
            Earn yield with Kamino while you save with friends. 
            Zero hidden fees. 100% on-chain.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link href="/dashboard">
              <PremiumButton size="lg" className="w-full sm:w-auto px-10 py-5 text-lg group">
                Enter Dashboard 
                <ArrowRight className="ml-2 w-5 h-5 transition-transform group-hover:translate-x-1" />
              </PremiumButton>
            </Link>
            <Link href="/pods/browse">
              <PremiumButton variant="outline" size="lg" className="w-full sm:w-auto px-10 py-5 text-lg">
                Explore Pods
              </PremiumButton>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-6 py-24 w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: <ShieldCheck className="w-10 h-10 text-gold-500" />,
              title: "On-Chain Security",
              desc: "Non-custodial smart contracts managed by Anchor. Your funds never leave the protocol's secure vault.",
            },
            {
              icon: <TrendingUp className="w-10 h-10 text-gold-500" />,
              title: "Yield Accumulation",
              desc: "Locked security deposits earn real-time yield through Kamino Finance vaults, increasing your returns.",
            },
            {
              icon: <Globe className="w-10 h-10 text-gold-500" />,
              title: "Global Compliance",
              desc: "Built-in KYC verification through Smile Identity ensures all participants are verified and trusted.",
            },
          ].map((feature, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
            >
              <GlassCard variant="emerald" className="h-full p-10 border-white/5 hover:border-emerald-500/20 transition-all">
                <div className="mb-6 p-3 bg-white/5 w-fit rounded-2xl">{feature.icon}</div>
                <h3 className="text-2xl font-bold font-outfit mb-4 text-white">{feature.title}</h3>
                <p className="text-white/40 leading-relaxed font-medium">{feature.desc}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Trust Stats */}
      <section className="w-full glass-emerald py-20 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-12">
          {[
            { label: "Total Volume", value: "$4.2M+" },
            { label: "Active Pods", value: "1,240" },
            { label: "Trust Score", value: "99.8%" },
            { label: "Yield Earned", value: "$124K" },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-xs font-black text-gold-500 uppercase tracking-widest mb-2">{stat.label}</div>
              <div className="text-4xl font-bold font-outfit text-white">{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-5xl mx-auto px-6 py-32 text-center w-full">
         <GlassCard className="py-20 bg-gradient-to-br from-emerald-900/40 to-black/40">
            <h2 className="text-4xl md:text-5xl font-bold font-outfit text-white mb-6">Ready to save together?</h2>
            <p className="text-white/50 mb-10 max-w-xl mx-auto">Create your own private pod for friends or join a public global circle today.</p>
            <Link href="/pods/create">
              <PremiumButton size="lg" className="px-12 py-6 text-xl">
                 Create Your Pod
              </PremiumButton>
            </Link>
         </GlassCard>
      </section>

      <footer className="py-12 border-t border-white/5 w-full text-center">
        <p className="text-white/20 text-sm font-medium">© 2026 ROSCA Protocol. Powered by Solana.</p>
      </footer>
    </div>
  );
}
