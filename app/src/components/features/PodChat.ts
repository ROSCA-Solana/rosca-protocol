import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}

export function PodChat({ podId, messages, onSend }: { 
  podId: string, 
  messages: ChatMessage[], 
  onSend: (text: string) => void 
}) {
  return `
    <div class="flex flex-col h-[500px] glass rounded-3xl border-white/5 overflow-hidden animate-in fade-in duration-500">
      <!-- Chat Header -->
      <div class="px-6 py-4 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <div>
            <div class="text-xs font-bold text-white uppercase tracking-tight">Pod Encrypted Chat</div>
            <div class="text-[9px] text-emerald-400 uppercase font-black tracking-widest flex items-center gap-1.5">
               <span class="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
               Solana E2EE Active
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/5">
           <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-opacity="0.4" stroke-width="3"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3-3.5 3.5z"/></svg>
           <span class="text-[9px] text-white/40 font-black uppercase">Member Access Only</span>
        </div>
      </div>

      <!-- Message List -->
      <div id="chat-messages" class="flex-1 p-6 overflow-y-auto space-y-4 bg-gradient-to-b from-transparent to-black/20">
        ${messages.length === 0 ? `
          <div class="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 grayscale opacity-20">
             <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
             <p class="text-xs font-bold uppercase tracking-widest">No secure transmissions found.<br/>Be the first to rotate some knowledge.</p>
          </div>
        ` : messages.map((m, i) => `
          <div class="flex flex-col ${i % 2 === 0 ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2">
             <div class="flex items-center gap-2 mb-1.5">
               <span class="text-[9px] text-white/20 uppercase font-black">${m.sender.slice(0, 4)}...${m.sender.slice(-4)}</span>
               <span class="text-[9px] text-white/10 italic">${new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
             </div>
             <div class="${cn(
               "max-w-[80%] p-4 rounded-2xl text-sm font-medium leading-relaxed",
               i % 2 === 0 ? "bg-emerald-500/10 text-emerald-50 border border-emerald-500/20 rounded-tr-none" : "bg-white/5 text-white/70 border border-white/5 rounded-tl-none"
             )}">
                ${m.text}
             </div>
          </div>
        `).join('')}
      </div>

      <!-- Chat Input -->
      <div class="p-6 border-t border-white/5 bg-white/[0.01]">
        <div class="flex gap-4">
           <div class="flex-1 relative group">
              <input type="text" id="chat-input" placeholder="Type a secure message..." class="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-6 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-emerald-500/40 focus:bg-white/[0.08] transition-all">
              <div class="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-0 group-focus-within:opacity-100 transition-opacity">
                <span class="text-[8px] text-white/20 uppercase font-black">Press Intro</span>
                <div class="w-4 h-4 rounded-md border border-white/10 flex items-center justify-center text-[10px] text-white/20 font-bold">↵</div>
              </div>
           </div>
           ${PremiumButton({ id: 'chat-send', label: 'Sign & Send', variant: 'primary', className: 'h-14 px-8' })}
        </div>
      </div>
    </div>
  `;
}
