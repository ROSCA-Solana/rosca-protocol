import { cn } from '../../lib/utils';

export function NotificationPanel({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  if (!isOpen) return '';

  const notifications = [
    { title: 'Payout Received!', body: 'You received 5,000 USDC from Alpha Builders.', time: '2h ago', type: 'success' },
    { title: 'Payment Due', body: 'Round 5 contribution is due in 12 hours.', time: '5h ago', type: 'warning' },
    { title: 'New Member Joined', body: 'Sarah joined Liquid Loop as member #8.', time: '1d ago', type: 'info' },
  ];

  return `
    <div id="notif-overlay" class="fixed inset-0 z-50"></div>
    <div class="absolute right-0 top-full mt-4 w-96 glass p-8 rounded-[32px] border-white/10 shadow-3xl animate-in fade-in slide-in-from-top-4 duration-300 z-[60]">
      <header class="flex justify-between items-center mb-8">
        <h3 class="text-xl font-black font-outfit uppercase tracking-tighter">Notifications</h3>
        <button class="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Clear All</button>
      </header>

      <div class="space-y-4">
        ${notifications.map(n => `
          <div class="p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-emerald-500/20 transition-all cursor-pointer group">
            <div class="flex justify-between items-start mb-1">
              <span class="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">${n.title}</span>
              <span class="text-[9px] text-white/20 uppercase font-black">${n.time}</span>
            </div>
            <p class="text-[11px] text-white/40 leading-relaxed">${n.body}</p>
          </div>
        `).join('')}
      </div>

      <footer class="mt-8 pt-6 border-t border-white/5 text-center">
        <button class="text-[10px] text-white/20 uppercase font-black hover:text-white transition-colors">View All Activity</button>
      </footer>
    </div>
  `;
}
