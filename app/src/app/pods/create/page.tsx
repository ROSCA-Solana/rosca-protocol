"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Shield, Clock, Users, Zap, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { GlassCard } from "@/components/ui/GlassCard";
import { PremiumButton } from "@/components/ui/PremiumButton";
import { cn } from "@/lib/utils";

const STEPS = ["Basics", "Financials", "Review"];

export default function CreatePod() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    name: "",
    contributionAmount: 10,
    maxMembers: 5,
    cycleDuration: 7,
    yieldEnabled: true,
    isPrivate: false,
  });

  const nextStep = () => setStep(s => Math.min(s + 1, STEPS.length - 1));
  const prevStep = () => setStep(s => Math.max(s - 1, 0));

  return (
    <div className="min-h-screen bg-black pb-32">
      <Navbar />

      <div className="max-w-3xl mx-auto px-6 pt-32">
        <button 
          onClick={() => router.back()}
          className="flex items-center text-emerald-500/60 hover:text-white transition-colors mb-8 group"
        >
          <ArrowLeft className="w-5 h-5 mr-2 transition-transform group-hover:-translate-x-1" />
          Back to Dashboard
        </button>

        <div className="mb-12">
          <h1 className="text-4xl font-bold font-outfit text-white mb-6">Create New Pod</h1>
          
          <div className="flex items-center space-x-4">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center space-x-3">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all duration-500",
                  step >= i ? "bg-gold-500 text-white shadow-lg shadow-gold-500/30" : "bg-white/5 text-white/30"
                )}>
                  {step > i ? <CheckCircle2 className="w-5 h-5" /> : i + 1}
                </div>
                <span className={cn(
                  "text-xs font-bold uppercase tracking-widest",
                  step >= i ? "text-white" : "text-white/20"
                )}>
                  {s}
                </span>
                {i < STEPS.length - 1 && <div className="w-8 h-px bg-white/10" />}
              </div>
            ))}
          </div>
        </div>

        <GlassCard className="border-emerald-500/20 shadow-2xl">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-emerald-500/60 mb-3">Pod Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Weekly Savings Circle"
                    className="input-premium w-full text-lg"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-emerald-500/60 mb-3">Max Members</label>
                    <div className="flex items-center space-x-4 glass bg-emerald-950/40 p-2 rounded-xl border border-white/5">
                       <button onClick={() => setFormData({...formData, maxMembers: Math.max(2, formData.maxMembers - 1)})} className="w-10 h-10 rounded-lg hover:bg-white/5 flex items-center justify-center text-white">-</button>
                       <span className="flex-grow text-center font-bold text-white">{formData.maxMembers}</span>
                       <button onClick={() => setFormData({...formData, maxMembers: Math.min(20, formData.maxMembers + 1)})} className="w-10 h-10 rounded-lg hover:bg-white/5 flex items-center justify-center text-white">+</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-emerald-500/60 mb-3">Privacy</label>
                    <button 
                      onClick={() => setFormData({...formData, isPrivate: !formData.isPrivate})}
                      className={cn(
                        "w-full py-3 px-4 rounded-xl border transition-all text-sm font-bold flex items-center justify-center",
                        formData.isPrivate ? "border-gold-500/50 bg-gold-500/10 text-gold-500" : "border-white/5 bg-white/5 text-white/40"
                      )}
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      {formData.isPrivate ? "Private Pod" : "Public Pod"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-emerald-500/60 mb-3">Contribution (USDC)</label>
                  <div className="flex items-end space-x-4">
                    <input 
                      type="number" 
                      className="input-premium w-full text-3xl font-bold font-outfit"
                      value={formData.contributionAmount}
                      onChange={e => setFormData({...formData, contributionAmount: Number(e.target.value)})}
                    />
                    <span className="text-xl font-bold font-outfit text-white/30 mb-2">USDC</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-between">
                   <div className="flex items-center">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 mr-4">
                        <Zap className="w-5 h-5 fill-emerald-500" />
                      </div>
                      <div>
                        <div className="font-bold text-white">Enable DeFi Yield</div>
                        <div className="text-[10px] text-white/40">Security deposits earn yield via Kamino</div>
                      </div>
                   </div>
                   <button 
                    onClick={() => setFormData({...formData, yieldEnabled: !formData.yieldEnabled})}
                    className={cn(
                      "w-12 h-6 rounded-full relative transition-colors duration-500",
                      formData.yieldEnabled ? "bg-emerald-500" : "bg-white/10"
                    )}
                   >
                     <div className={cn(
                       "absolute top-1 w-4 h-4 bg-white rounded-full transition-transform duration-500",
                       formData.yieldEnabled ? "left-7" : "left-1"
                     )} />
                   </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex flex-col items-center justify-center text-center space-y-2 py-6">
                   <div className="w-20 h-20 rounded-full bg-gold-500/20 flex items-center justify-center text-gold-500 mb-2">
                      <Shield className="w-10 h-10" />
                   </div>
                   <h3 className="text-xl font-bold text-white">Security Checkpoint</h3>
                   <p className="text-sm text-white/40 max-w-xs">Creating a pod requires a security deposit. Ensure you have enough USDC in your wallet.</p>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between py-3 border-b border-white/5">
                    <span className="text-white/40 text-sm">Pod Name</span>
                    <span className="text-white font-bold">{formData.name || "Untitled Pod"}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-white/5">
                    <span className="text-white/40 text-sm">Members</span>
                    <span className="text-white font-bold">{formData.maxMembers}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-white/5">
                    <span className="text-white/40 text-sm">Contribution</span>
                    <span className="text-white font-bold font-outfit">{formData.contributionAmount} USDC</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-12 flex justify-between">
            <button 
              onClick={prevStep}
              className={cn(
                "px-6 py-3 rounded-xl font-bold transition-all text-white/40 hover:text-white",
                step === 0 && "opacity-0 pointer-events-none"
              )}
            >
              Previous
            </button>
            
            {step < STEPS.length - 1 ? (
              <PremiumButton onClick={nextStep} className="group">
                Continue
                <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
              </PremiumButton>
            ) : (
              <PremiumButton variant="primary" className="group" isLoading={false}>
                Confirm & Create Pod
              </PremiumButton>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
