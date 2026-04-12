import './style.css';
import { mount } from './lib/utils';
import { connectWallet } from './lib/wallet';
import { PremiumButton } from './components/ui/PremiumButton';
import { RotationRing } from './components/features/RotationRing';

async function handleConnect() {
  const btn = document.getElementById('connect-btn');
  if (btn) btn.innerText = 'Connecting...';
  
  try {
    const address = await connectWallet();
    renderApp(address);
  } catch (err) {
    if (btn) btn.innerText = 'Connect Wallet';
    console.error(err);
  }
}

function renderApp(address: string | null = null) {
  // Navigation
  mount('navbar', `
    <div class="text-xl font-bold font-outfit text-gold-500">ROSCA</div>
    ${PremiumButton({ 
      id: 'connect-btn',
      label: address ? `${address.slice(0, 4)}...${address.slice(-4)}` : 'Connect Wallet', 
      variant: address ? 'secondary' : 'primary' 
    })}
  `);

  // Content
  mount('main-content', `
    <div class="space-y-12">
      <header class="text-center space-y-4">
        <h1 class="text-6xl font-black font-outfit bg-clip-text text-transparent bg-gradient-to-b from-white to-white/40 leading-tight">
          Rosca Protocol
        </h1>
        <p class="text-white/50 max-w-xl mx-auto text-lg">
          Decentralized savings circles on Solana. Trust your math, not your middleman.
        </p>
      </header>

      <div class="max-w-md mx-auto py-12 glass rounded-3xl p-8 border-white/10 shadow-2xl">
        ${RotationRing({ current: 3, total: 8 })}
        <div class="mt-8 text-center space-y-2">
          <div class="text-sm text-white/40">Next Payout</div>
          <div class="text-2xl font-bold text-emerald-400">10,240 <span class="text-xs opacity-60">USDC</span></div>
        </div>
      </div>
    </div>
  `);

  // Event Listeners
  if (!address) {
    document.getElementById('connect-btn')?.addEventListener('click', handleConnect);
  }
}

// Initial Boot
renderApp();
