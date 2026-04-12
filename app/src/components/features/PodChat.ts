import { cn } from '../../lib/utils';

export function PodChat() {
  const messages = [
    { sender: '0x24...ae12', text: 'Hey everyone, just sent my round 4 contribution!', time: '10:42 AM' },
    { sender: '0x8D...rfCN', text: 'Confirmed. We are only 2 members away from rotation.', time: '10:45 AM', isSelf: true },
    { sender: '0xFee...yr4S', text: 'I am ready for the payout round tomorrow 🎉', time: '11:02 AM' },
  ];

  return `
    <div class="space-y-6">
      <div class="flex items-center gap-3 px-2">
        <div class="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <div>
          <h4 class="text-xs text-white/60 font-black uppercase tracking-widest">Encrypted Chat</h4>
          <p class="text-[9px] text-white/20 uppercase font-black">End-to-End Secure • Zero Data Retention</p>
        </div>
      </div>

      <div class="space-y-4 max-h-64 overflow-y-auto custom-scrollbar pr-4">
        ${messages.map(m => `
          <div class="space-y-1">
            <div class="flex justify-between items-center mr-2">
              <span class="text-[9px] font-black uppercase tracking-widest ${m.isSelf ? 'text-emerald-400' : 'text-white/20'}">${m.sender}</span>
              <span class="text-[8px] text-white/10 font-black">${m.time}</span>
            </div>
            <div class="p-3 glass rounded-2xl text-[11px] text-white/60 leading-relaxed border-white/5">
              ${m.text}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="relative group">
        <input type="text" placeholder="Type an encrypted message..." class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-emerald-500/40 transition-all">
        <button class="absolute right-3 top-1/2 -translate-y-1/2 text-white/20 hover:text-emerald-400 transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
        </button>
      </div>
    </div>
  `;
}
