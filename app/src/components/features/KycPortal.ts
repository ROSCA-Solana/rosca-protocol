import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export interface KycSubmission {
  wallet: string;
  name: string;
  docId: string;
  status: 'Pending' | 'Verified' | 'Rejected';
  timestamp: number;
}

export function KycPortal({ submissions, onVerify }: { 
  submissions: KycSubmission[], 
  onVerify: (wallet: string) => void 
}) {
  return `
    <div class="space-y-12 py-10 animate-in fade-in duration-700">
      <header>
        <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">KYC Authority Portal</h1>
        <p class="text-white/40">Authorized backend terminal for identity verification and on-chain synchronization.</p>
      </header>

      <div class="grid grid-cols-1 gap-6">
        ${submissions.length === 0 ? `
          <div class="glass p-20 rounded-[48px] border-white/5 flex flex-col items-center justify-center text-center">
             <div class="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6 text-white/20">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
             </div>
             <h3 class="text-xl font-bold text-white/40">Queue Empty</h3>
             <p class="text-sm text-white/20 mt-2">All identity transmissions have been processed.</p>
          </div>
        ` : submissions.map((s, i) => `
          <div class="glass p-8 rounded-[32px] border-white/5 flex items-center justify-between group hover:border-emerald-500/20 transition-all">
             <div class="flex items-center gap-6">
                <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-white/10 to-transparent flex items-center justify-center text-white/40 font-mono font-bold">
                   ${i + 1}
                </div>
                <div>
                   <div class="flex items-center gap-3 mb-1">
                      <span class="text-lg font-bold text-white">${s.name}</span>
                      <span class="px-2 py-0.5 rounded-full bg-gold-500/10 text-gold-500 text-[8px] font-black uppercase tracking-widest">${s.status}</span>
                   </div>
                   <div class="flex items-center gap-3 text-xs text-white/20 font-mono">
                      <span>${s.wallet}</span>
                      <span class="w-1 h-1 rounded-full bg-white/10"></span>
                      <span>ID: ${s.docId.slice(0, 4)}****</span>
                   </div>
                </div>
             </div>
             
             <div class="flex items-center gap-4">
                <div class="text-right mr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                   <div class="text-[9px] text-white/20 uppercase font-black">Submitted</div>
                   <div class="text-xs font-bold text-white/40">${new Date(s.timestamp).toLocaleDateString()}</div>
                </div>
                ${s.status === 'Pending' ? `
                   ${PremiumButton({ id: `verify-${s.wallet}`, label: 'Approve & Sync', variant: 'primary', className: 'h-12 px-8' })}
                ` : `
                   <div class="h-12 px-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3 text-emerald-500 text-xs font-bold">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                      On-chain Verified
                   </div>
                `}
             </div>
          </div>
        `).join('')}
      </div>

      <!-- Security Notice -->
      <div class="p-8 glass rounded-[32px] border-red-500/10 bg-red-500/[0.02]">
         <div class="flex items-start gap-4">
            <div class="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 shrink-0">
               <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4m0 4h.01"/></svg>
            </div>
            <div>
               <h4 class="text-red-400 font-bold mb-1">Authorization Protocol</h4>
               <p class="text-sm text-red-400/60 leading-relaxed italic">
                  Executing 'Approve & Sync' triggers a Solana transaction that updates the protocol state. 
                  Identify Hash is SHA-256 derived from the encrypted storage. Only authorized Backend Authority keys can sign this operation.
               </p>
            </div>
         </div>
      </div>
    </div>
  `;
}
