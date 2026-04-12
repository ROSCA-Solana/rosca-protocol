import { cn } from '../lib/utils';

export function Navbar() {
  const items = [
    { label: 'Home', href: '#' },
    { label: 'Dashboard', href: '#dashboard' },
    { label: 'Browse', href: '#browse' },
  ];

  const currentHash = window.location.hash || '#';

  const navItems = items.map(item => `
    <a 
      href="${item.href}" 
      class="${cn(
        "flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-300 font-bold text-xs",
        currentHash === item.href 
          ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" 
          : "text-white/60 hover:text-white hover:bg-white/5"
      )}"
    >
      ${item.label}
    </a>
  `).join('');

  return `
    <div class="glass-emerald rounded-3xl p-2 flex items-center justify-between shadow-2xl shadow-emerald-950/50">
      <div class="flex items-center space-x-2 px-4 group">
        <div class="w-8 h-8 rounded-full bg-gold-500 shadow-lg shadow-gold-500/50"></div>
        <span class="text-xl font-bold font-outfit text-white">ROSCA</span>
      </div>
      
      <div class="flex items-center space-x-1 bg-white/5 rounded-2xl p-1">
        ${navItems}
      </div>

      <div class="px-2">
        <button id="connect-wallet" class="bg-gold-500 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg shadow-gold-500/20 hover:scale-105 transition-transform">
          CONNECT
        </button>
      </div>
    </div>
  `;
}
