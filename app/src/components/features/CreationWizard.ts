import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export function CreationWizard({ step, isOpen, onNext, onPrev, onClose }: { step: number, isOpen: boolean, onNext: () => void, onPrev: () => void, onClose: () => void }) {
  if (!isOpen) return '';

  const steps = [
    { title: 'Identity', desc: 'Define your circle' },
    { title: 'Economics', desc: 'Set contribution terms' },
    { title: 'Governance', desc: 'Define membership' },
    { title: 'Review', desc: 'Finalize & Launch' }
  ];

  return `
    <div id="wizard-overlay" class="fixed inset-0 bg-black/90 backdrop-blur-xl z-[70] flex items-center justify-center p-6 animate-in fade-in duration-500">
      <div class="w-full max-w-4xl glass rounded-[48px] border-white/5 shadow-3xl flex flex-col h-[700px] overflow-hidden animate-in zoom-in-95 duration-500">
        
        <div class="flex flex-1 overflow-hidden">
          <!-- Sidebar Progress -->
          <div class="w-80 border-r border-white/5 p-12 bg-white/[0.01] flex flex-col justify-between">
            <div class="space-y-10">
              <h2 class="text-3xl font-black font-outfit uppercase tracking-tighter text-white">Pod launch</h2>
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
                      <div class="text-[10px] text-white/20 uppercase font-black">${s.desc}</div>
                      <div class="text-sm font-bold ${step === i + 1 ? 'text-white' : 'text-white/40'}">${s.title}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
            
            <button id="close-wizard" class="flex items-center gap-3 text-[10px] text-white/20 uppercase font-black hover:text-white transition-colors group">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              Cancel Mission
            </button>
          </div>

          <!-- Content Area -->
          <div class="flex-1 p-16 flex flex-col justify-between">
            <div class="animate-in slide-in-from-bottom-4 duration-500">
              ${step === 1 ? `
                <div class="space-y-8">
                   <h3 class="text-5xl font-black font-outfit uppercase tracking-tighter text-white">Name Your Circle</h3>
                   <p class="text-white/40 text-lg">Every great rotation starts with an identity. Choose a name that reflects your community.</p>
                   <div class="space-y-2">
                     <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Pod Name</label>
                     <input type="text" placeholder="e.g. ALPHA BUILDERS 2026" class="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-2xl font-bold text-white placeholder:text-white/10 focus:outline-none focus:border-emerald-500/40 transition-all">
                   </div>
                </div>
              ` : step === 2 ? `
                <div class="space-y-8">
                   <h3 class="text-5xl font-black font-outfit uppercase tracking-tighter text-white">Economics</h3>
                   <p class="text-white/40 text-lg">Define the savings power of this pod.</p>
                   <div class="grid grid-cols-2 gap-8">
                      <div class="space-y-2">
                        <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Contribution (USDC)</label>
                        <input type="number" value="1000" class="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-2xl font-bold text-white focus:outline-none focus:border-emerald-500/40 transition-all">
                      </div>
                      <div class="space-y-2">
                        <label class="text-[10px] text-white/20 uppercase font-black tracking-[0.2em] ml-2">Cycle (Days)</label>
                        <input type="number" value="7" class="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-2xl font-bold text-white focus:outline-none focus:border-emerald-500/40 transition-all">
                      </div>
                   </div>
                </div>
              ` : `
                <div class="py-20 text-center"><h3 class="text-3xl font-bold text-white/40">Configuration Ready for Review</h3></div>
              `}
            </div>

            <footer class="flex items-center justify-between pt-8 border-t border-white/5">
              ${step > 1 ? `<button id="wizard-prev" class="text-sm font-bold text-white/40 hover:text-white transition-colors">Previous</button>` : '<div></div>'}
              <div class="flex gap-4">
                ${PremiumButton({ id: 'wizard-next', label: step === 4 ? 'Launch On-chain' : 'Continue', variant: 'primary', className: 'px-12' })}
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  `;
}
