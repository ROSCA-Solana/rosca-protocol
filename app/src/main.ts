import './style.css';
import { mount } from './lib/utils';
import { connectWallet } from './lib/wallet';
import { Sidebar } from './components/layout/Sidebar';
import { PremiumButton } from './components/ui/PremiumButton';
import { RotationRing } from './components/features/RotationRing';
import { StatCard } from './components/ui/StatCard';
import { PodCard } from './components/features/PodCard';

// 1. App State
interface AppState {
  address: string | null;
  currentPage: string;
}

const state: AppState = {
  address: null,
  currentPage: window.location.hash.slice(1) || 'home',
};

// 2. Router
function handleRoute() {
  state.currentPage = window.location.hash.slice(1) || 'home';
  renderApp();
}

// 3. Handlers
async function handleConnect() {
  const btn = document.getElementById('connect-btn');
  if (btn) btn.innerText = 'Connecting...';
  try {
    const address = await connectWallet();
    state.address = address;
    renderApp();
  } catch (err) {
    if (btn) btn.innerText = 'Connect Wallet';
    console.error(err);
  }
}

// 4. Page Content Generators
function getPageContent() {
  switch (state.currentPage) {
    case 'home':
      return `
        <div class="space-y-16 py-10">
          <header class="space-y-6">
            <h1 class="text-8xl font-black font-outfit uppercase tracking-tighter leading-[0.85] animate-in slide-in-from-left duration-700">
              Protocol<br/><span class="text-gold-500 text-glow">Explorer</span>
            </h1>
            <p class="text-white/40 max-w-xl text-lg leading-relaxed">
              Verify the decentralized pulse of the ROSCA protocol. Real-time on-chain metrics for television value locked and member growth.
            </p>
          </header>
          
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            ${StatCard({ label: 'Total Value Locked', value: '$12.4M', trend: '+12.5%', icon: 'Shield' })}
            ${StatCard({ label: 'Active Members', value: '8,241', trend: '+5.2%', icon: 'Users' })}
            ${StatCard({ label: 'Treasury Yield', value: '6.4%', trend: 'Stable', icon: 'Zap' })}
          </div>

          <div class="glass p-12 rounded-[40px] border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent">
             <div class="max-w-md mx-auto text-center space-y-6">
                <h2 class="text-3xl font-bold font-outfit">Join the Rotation</h2>
                <p class="text-white/40">Secure, trustless, and community-driven savings loops. Start your journey today.</p>
                <div class="pt-4 flex justify-center gap-4">
                  ${PremiumButton({ id: 'cta-browse', label: 'Browse Pods', variant: 'primary' })}
                </div>
             </div>
          </div>
        </div>
      `;
    case 'browse':
      return `
        <div class="space-y-12 py-10">
          <header class="flex justify-between items-end">
             <div>
                <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Marketplace</h1>
                <p class="text-white/40">Find the circle that matches your savings goals.</p>
             </div>
             <div class="flex gap-2">
                <button class="px-4 py-2 glass rounded-lg text-xs font-bold text-white/60">Filter</button>
                <button class="px-4 py-2 glass rounded-lg text-xs font-bold text-white/60">Search</button>
             </div>
          </header>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            ${PodCard({ pod: { name: 'Alpha Builders', contribution: '1,000 USDC', cycle: '7 Days', members: '8/12', status: 'Forming' }})}
            ${PodCard({ pod: { name: 'Solana Savvy', contribution: '5,000 USDC', cycle: '30 Days', members: '12/12', status: 'Active' }})}
            ${PodCard({ pod: { name: 'Early Birds', contribution: '250 USDC', cycle: '14 Days', members: '4/8', status: 'Forming' }})}
            ${PodCard({ pod: { name: 'Liquidity Loop', contribution: '2,500 USDC', cycle: '7 Days', members: '10/10', status: 'Active' }})}
          </div>
        </div>
      `;
    case 'dashboard':
      return `
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-10 py-10">
          <div class="xl:col-span-2 space-y-10">
            <header>
              <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">My Circles</h1>
              <p class="text-white/40">Your participation and reputation across the protocol.</p>
            </header>
            
            <div class="glass p-16 rounded-[48px] border-white/5 flex flex-col items-center bg-gradient-to-b from-emerald-500/5 to-transparent">
              <div class="mb-12">
                ${RotationRing({ current: 4, total: 10 })}
              </div>
              <div class="text-center space-y-4">
                <div class="text-sm text-white/20 uppercase font-black tracking-[0.2em]">Live Round Statistics</div>
                <div class="text-5xl font-black font-outfit text-white">4 / 10</div>
                <div class="flex items-center gap-4 text-emerald-400 font-bold justify-center">
                  <span>Current Pot: 12,000 USDC</span>
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>
              </div>
              <div class="mt-12">
                ${PremiumButton({ id: 'pay-btn', label: 'Contribute 1,200 USDC', variant: 'primary', className: 'px-12' })}
              </div>
            </div>
          </div>

          <div class="space-y-8">
            <div class="glass p-8 rounded-[32px] border-white/5">
              <h3 class="text-xl font-bold mb-6 font-outfit">Payout History</h3>
              <div class="space-y-6">
                ${['12,000 USDC from Pod Alpha', '2,500 USDC from Pod Savvy'].map(log => `
                  <div class="flex items-center gap-4 group">
                    <div class="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                    </div>
                    <div>
                      <div class="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">${log}</div>
                      <div class="text-[10px] text-white/20 uppercase font-black">Success • 2 days ago</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    case 'admin-overview':
    case 'admin-kyc':
    case 'admin-pods':
      return `
        <div class="space-y-12 py-10 animate-in fade-in duration-500">
          <header class="space-y-2">
            <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter text-emerald-400">Control Center</h1>
            <p class="text-white/40">Secure protocol management interface for authorized administrators.</p>
          </header>
          
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
             <div class="glass p-6 rounded-2xl border-l-4 border-emerald-500">
                <div class="text-[10px] text-white/20 uppercase font-black mb-1">Total TVL</div>
                <div class="text-2xl font-bold font-outfit">$12,410,200</div>
             </div>
             <div class="glass p-6 rounded-2xl">
                <div class="text-[10px] text-white/20 uppercase font-black mb-1">Stagnant Pods</div>
                <div class="text-2xl font-bold font-outfit text-gold-500">3</div>
             </div>
             <div class="glass p-6 rounded-2xl">
                <div class="text-[10px] text-white/20 uppercase font-black mb-1">KYC Pending</div>
                <div class="text-2xl font-bold font-outfit text-emerald-400">12</div>
             </div>
             <div class="glass p-6 rounded-2xl">
                <div class="text-[10px] text-white/20 uppercase font-black mb-1">Fee Revenue</div>
                <div class="text-2xl font-bold font-outfit">42.5 SOL</div>
             </div>
          </div>

          <div class="glass-emerald p-8 rounded-[40px] border-white/5">
             <div class="flex justify-between items-center mb-8">
                <h3 class="text-xl font-bold font-outfit uppercase tracking-wider">KYC Verification Queue</h3>
                <button class="px-4 py-2 glass rounded-xl text-[10px] font-black uppercase tracking-widest text-emerald-400">Bulk Approve</button>
             </div>
             <div class="space-y-4">
                ${[
                  { wallet: '8Dhqcd2a1GW4CKHwGLsqARqyXAozD3Y4riinDSEqrfCN', score: 85, status: 'Pending' },
                  { wallet: 'FeeN33wmSuNCZAtMrHce9Hx3qdbQQDop5WMPZhreyr4S', score: 92, status: 'Review' },
                  { wallet: 'AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb', score: 78, status: 'Pending' }
                ].map(user => `
                  <div class="flex items-center justify-between p-6 glass rounded-2xl hover:border-emerald-500/30 transition-all group">
                    <div class="flex items-center gap-4">
                      <div class="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center font-bold text-white/20">${user.wallet[0]}</div>
                      <div>
                        <div class="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">${user.wallet}</div>
                        <div class="text-[10px] text-white/20 font-black">Applied 10m ago • Reputation: ${user.score}</div>
                      </div>
                    </div>
                    <button class="px-6 py-2 bg-emerald-500/10 text-emerald-500 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all">Verify Wallet</button>
                  </div>
                `).join('')}
             </div>
          </div>
        </div>
      `;
    default:
      return `<div class="p-20 text-center"><h1 class="text-4xl text-white/20 font-black uppercase font-outfit">Access Denied</h1></div>`;
  }
}

// 5. Main Render Loop
function renderApp() {
  // Sidebar
  mount('sidebar', Sidebar({ address: state.address }));
  
  // Navbar
  mount('navbar', `
    <div class="flex-1"></div>
    <div class="flex items-center gap-6">
      ${state.address ? `
        <div class="flex items-center gap-4 glass px-5 py-2.5 rounded-2xl border-white/5 hover:border-white/10 transition-all cursor-pointer group">
          <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300"></div>
          <div class="flex flex-col">
            <span class="text-[9px] text-white/30 uppercase font-black leading-none mb-0.5">Wallet</span>
            <span class="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">${state.address.slice(0, 4)}...${state.address.slice(-4)}</span>
          </div>
        </div>
      ` : ''}
      ${PremiumButton({ 
        id: 'connect-btn',
        label: state.address ? 'Connected' : 'Connect Wallet', 
        variant: state.address ? 'secondary' : 'primary' 
      })}
    </div>
  `);

  // Content
  mount('main-content', getPageContent());

  // Event Listeners
  if (!state.address) {
    document.getElementById('connect-btn')?.addEventListener('click', handleConnect);
  }
  
  // Internal Page Links
  document.getElementById('cta-browse')?.addEventListener('click', () => {
    window.location.hash = '#browse';
  });
}

// 6. Initialization
window.addEventListener('hashchange', handleRoute);
renderApp();
console.log('Premium ROSCA Universe v3.0 Initialized');
