import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export interface WizardData {
  name: string;
  contribution: number;
  cycle: number;
  maxMembers: number;
  isPrivate: boolean;
  yieldEnabled: boolean;
  rotationType: 'Sequential' | 'MemberChoice' | 'CreatorAssigned';
  creatorSlot: number | null;
}

export function CreationWizard({ step, isOpen, data, onNext, onPrev, onClose }: { 
  step: number, 
  isOpen: boolean, 
  data: WizardData,
  onNext: () => void, 
  onPrev: () => void, 
  onClose: () => void 
}) {
  if (!isOpen) return '';

  const steps = [
    { title: 'Identity', desc: 'Define your circle' },
    { title: 'Economics', desc: 'Set contribution terms' },
    { title: 'Governance', desc: 'Define membership & mode' },
    { title: 'Review', desc: 'Finalize & Launch' }
  ];

  return `
    <div id="wizard-overlay" class="fixed inset-0 bg-black/95 backdrop-blur-2xl z-[70] flex items-center justify-center p-6 animate-in fade-in duration-500">
      <div class="w-full max-w-5xl glass rounded-[48px] border-white/5 shadow-4xl flex flex-col h-[750px] overflow-hidden animate-in zoom-in-95 duration-500">
        
        <div class="flex flex-1 overflow-hidden">
          <!-- Sidebar Progress -->
          <div class="w-80 border-r border-white/5 p-12 bg-white/[0.01] flex flex-col justify-between">
            <div class="space-y-10">
              <h2 class="text-3xl font-black font-outfit uppercase tracking-tighter text-white">Full-Sync launch</h2>
              <div class="space-y-8">
                ${steps.map((s, i) => `
                  <div class="flex items-center gap-4 group">
                    <div class="${cn(
                      "w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold transition-all",
                      step === i + 1 ? "border-emerald-500 text-emerald-500 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.3)]" : 
                      step > i + 1 ? "border-emerald-500 bg-emerald-500 text-black" : "border-white/10 text-white/20"
                    )}">
                      ${step > i + 1 ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>` : i + 1}
                    </div>
                    <div>
                      <div class="text-[10px] text-white/20 uppercase font-black tracking-widest leading-none mb-1">${s.desc}</div>
                      <div class="text-sm font-bold ${step === i + 1 ? 'text-white' : 'text-white/40'}">${s.title}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
            
            <button id="close-wizard" class="flex items-center gap-3 text-[10px] text-white/20 uppercase font-black hover:text-white transition-colors group">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              Abort Launch
            </button>
          </div>

          <!-- Content Area -->
          <div class="flex-1 p-16 flex flex-col justify-between overflow-y-auto">
            <div class="animate-in slide-in-from-bottom-4 duration-500">
              ${step === 1 ? `
                <div class="space-y-8">
                   <h3 class="text-5xl font-black font-outfit uppercase tracking-tighter text-white">Circle Identity</h3>
                   <p class="text-white/40 text-lg">Define the on-chain branding of your Pod.</p>
                   <div class="space-y-4">
                     <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Pod Name (Immutable)</label>
                     <input type="text" id="wiz-name" value="${data.name}" placeholder="e.g. EMERALD CIRCLE Alpha" class="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-2xl font-bold text-white placeholder:text-white/10 focus:outline-none focus:border-emerald-500/40 transition-all">
                   </div>
                </div>
              ` : step === 2 ? `
                <div class="space-y-8">
                   <h3 class="text-5xl font-black font-outfit uppercase tracking-tighter text-white">Economics</h3>
                   <p class="text-white/40 text-lg">Set the contribution and cycle parameters.</p>
                   <div class="grid grid-cols-2 gap-8">
                      <div class="space-y-4">
                        <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Contribution per Member (USDC)</label>
                        <input type="number" id="wiz-amount" value="${data.contribution}" class="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-2xl font-bold text-white focus:outline-none focus:border-emerald-500/40 transition-all">
                      </div>
                      <div class="space-y-4">
                        <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Cycle Frequency (Days)</label>
                        <input type="number" id="wiz-cycle" value="${data.cycle}" class="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-2xl font-bold text-white focus:outline-none focus:border-emerald-500/40 transition-all">
                      </div>
                   </div>
                   <div class="p-6 glass rounded-2xl border-emerald-500/10 flex items-center gap-4">
                      <div class="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                         <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                      </div>
                      <p class="text-xs text-white/40">The first round is always a <span class="text-emerald-400 font-bold">Security Deposit Round</span>. Nobody receives a payout in Round 0.</p>
                   </div>
                </div>
              ` : step === 3 ? `
                <div class="space-y-10">
                   <div>
                     <h3 class="text-5xl font-black font-outfit uppercase tracking-tighter text-white">Governance</h3>
                     <p class="text-white/40 text-lg mt-2">Define membership limits and payout logic.</p>
                   </div>
                   
                   <div class="grid grid-cols-2 gap-10">
                      <div class="space-y-6">
                         <div class="space-y-2">
                            <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Max Participation Pool</label>
                            <input type="range" id="wiz-max-members" min="2" max="50" value="${data.maxMembers}" class="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-500">
                            <div class="flex justify-between text-[10px] font-bold text-white/20"><span>2 MEMBERS</span><span id="max-val" class="text-emerald-400 text-xs">${data.maxMembers} MEMBERS</span><span>50 MAX</span></div>
                         </div>

                         <div class="space-y-2">
                            <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Rotation Type</label>
                            <select id="wiz-rotation" class="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white font-bold focus:outline-none">
                               <option value="Sequential" ${data.rotationType === 'Sequential' ? 'selected' : ''}>Sequential (Auto-FIFO)</option>
                               <option value="MemberChoice" ${data.rotationType === 'MemberChoice' ? 'selected' : ''}>Member Choice (Slot Picking)</option>
                               <option value="CreatorAssigned" ${data.rotationType === 'CreatorAssigned' ? 'selected' : ''}>Creator Assigned</option>
                            </select>
                         </div>
                      </div>

                      <div class="space-y-4">
                        <div class="flex items-center justify-between p-4 glass rounded-2xl border-white/5">
                           <div>
                              <div class="text-sm font-bold text-white">Private Circle</div>
                              <div class="text-[10px] text-white/40 uppercase font-black italic">Invite-only, not public</div>
                           </div>
                           <input type="checkbox" id="wiz-private" ${data.isPrivate ? 'checked' : ''} class="w-12 h-6 rounded-full appearance-none bg-white/10 checked:bg-emerald-500 transition-all cursor-pointer relative after:content-[''] after:absolute after:w-5 after:h-5 after:bg-white after:rounded-full after:left-0.5 after:top-0.5 checked:after:left-6.5 after:transition-all">
                        </div>
                        <div class="flex items-center justify-between p-4 glass rounded-2xl border-white/5">
                           <div>
                              <div class="text-sm font-bold text-white">Enable DeFi Yield</div>
                              <div class="text-[10px] text-white/40 uppercase font-black italic">Idle funds earn on Kamino</div>
                           </div>
                           <input type="checkbox" id="wiz-yield" ${data.yieldEnabled ? 'checked' : ''} class="w-12 h-6 rounded-full appearance-none bg-white/10 checked:bg-emerald-500 transition-all cursor-pointer relative after:content-[''] after:absolute after:w-5 after:h-5 after:bg-white after:rounded-full after:left-0.5 after:top-0.5 checked:after:left-6.5 after:transition-all">
                        </div>
                      </div>
                   </div>

                   ${data.rotationType === 'MemberChoice' ? `
                     <div class="space-y-4 animate-in slide-in-from-top-4 duration-500">
                        <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Choose Your Slot (Inaugural Payout Round)</label>
                        <div class="grid grid-cols-10 gap-2">
                           ${Array.from({ length: 10 }).map((_, i) => `
                              <button id="slot-${i}" class="h-12 glass rounded-lg flex items-center justify-center font-bold text-xs transition-all ${data.creatorSlot === i ? 'border-emerald-500 text-emerald-500 bg-emerald-500/10' : 'text-white/20 hover:border-white/20 hover:text-white'}">
                                 #${i}
                              </button>
                           `).join('')}
                        </div>
                     </div>
                   ` : ''}
                </div>
              ` : `
                <div class="space-y-12">
                   <h3 class="text-5xl font-black font-outfit uppercase tracking-tighter text-white">Mission Briefing</h3>
                   <div class="grid grid-cols-2 gap-12">
                      <div class="space-y-6">
                         <div class="space-y-1">
                            <div class="text-[10px] text-white/20 uppercase font-black">Designation</div>
                            <div class="text-2xl font-bold text-white">${data.name}</div>
                         </div>
                         <div class="space-y-1">
                            <div class="text-[10px] text-white/20 uppercase font-black">Per-Member Contribution</div>
                            <div class="text-2xl font-bold text-emerald-400">${data.contribution} USDC</div>
                         </div>
                         <div class="space-y-1">
                            <div class="text-[10px] text-white/20 uppercase font-black">Total Round Pot (Estimated)</div>
                            <div class="text-4xl font-black font-outfit text-white text-glow">${(data.contribution * data.maxMembers).toLocaleString()} USDC</div>
                         </div>
                      </div>
                      <div class="space-y-6">
                         <div class="space-y-1">
                            <div class="text-[10px] text-white/20 uppercase font-black">Capacity</div>
                            <div class="text-2xl font-bold text-white">${data.maxMembers} Slots</div>
                         </div>
                         <div class="space-y-1">
                            <div class="text-[10px] text-white/20 uppercase font-black">Logic Type</div>
                            <div class="text-2xl font-bold text-gold-500">${data.rotationType}</div>
                         </div>
                         <div class="space-y-1">
                            <div class="text-[10px] text-white/20 uppercase font-black">Cycle Duration</div>
                            <div class="text-2xl font-bold text-white">${data.cycle} Days</div>
                         </div>
                      </div>
                   </div>
                   <div class="p-8 glass rounded-[32px] border-white/5 bg-emerald-500/[0.02]">
                      <p class="text-sm text-white/40 italic leading-relaxed text-center">
                        Launch confirms pod deployment on Solana Mainnet/Devnet. Initial security deposit required upon launch. This action is irreversible once confirmed on-chain.
                      </p>
                   </div>
                </div>
              `}
            </div>

            <footer class="flex items-center justify-between pt-12 border-t border-white/5 bg-transparent relative z-10">
              ${step > 1 ? `<button id="wizard-prev" class="text-xs font-black uppercase text-white/20 hover:text-white tracking-widest transition-colors">Previous Step</button>` : '<div></div>'}
              <div class="flex gap-4">
                ${PremiumButton({ id: 'wiz-action', label: step === 4 ? 'Confirm & Deploy' : 'Next Step', variant: 'primary', className: 'px-16 h-16 text-lg' })}
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  `;
}
