import './style.css';
import { mount } from './lib/utils';
import { connectToWallet, disconnectWallet, getDetectedWallets, getSavedWalletId } from './lib/wallet';
import { Sidebar } from './components/layout/Sidebar';
import { PremiumButton } from './components/ui/PremiumButton';
import { RotationRing } from './components/features/RotationRing';
import { StatCard } from './components/ui/StatCard';
import { PodCard } from './components/features/PodCard';
import { SlotGrid } from './components/features/SlotGrid';
import { SlidingSheet } from './components/layout/SlidingSheet';
import { WalletMenu } from './components/layout/WalletMenu';
import { NotificationPanel } from './components/features/NotificationPanel';
import { PodChat } from './components/features/PodChat';
import { WalletSelector } from './components/ui/WalletSelector';
import { CreationWizard } from './components/features/CreationWizard';

// 1. App State
interface AppState {
  address: string | null;
  currentPage: string;
  isSheetOpen: boolean;
  selectedPod: any | null;
  isWalletMenuOpen: boolean;
  isNotificationsOpen: boolean;
  isWalletSelectorOpen: boolean;
  isWizardOpen: boolean;
  wizardStep: number;
}

const state: AppState = {
  address: null,
  currentPage: window.location.hash.slice(1) || 'home',
  isSheetOpen: false,
  selectedPod: null,
  isWalletMenuOpen: false,
  isNotificationsOpen: false,
  isWalletSelectorOpen: false,
  isWizardOpen: false,
  wizardStep: 1,
};

// 2. Router
function handleRoute() {
  state.currentPage = window.location.hash.slice(1) || 'home';
  closeSheet(); 
  state.isWalletMenuOpen = false;
  state.isNotificationsOpen = false;
  state.isWalletSelectorOpen = false;
  state.isWizardOpen = false;
  renderApp();
}

// 3. Handlers
function openWalletSelector() {
  state.isWalletSelectorOpen = true;
  renderApp();
}

function closeWalletSelector() {
  state.isWalletSelectorOpen = false;
  renderApp();
}

async function handleWalletSelection(id: string) {
  closeWalletSelector();
  const btn = document.getElementById('connect-btn');
  if (btn) btn.innerText = 'Connecting...';
  
  try {
    const address = await connectToWallet(id);
    state.address = address;
    renderApp();
  } catch (err: any) {
    if (btn) btn.innerText = 'Connect Wallet';
    alert(err.message || 'Connection failed');
    console.error(err);
  }
}

async function handleDisconnect() {
  try {
    await disconnectWallet();
    state.address = null;
    state.isWalletMenuOpen = false;
    window.location.hash = '#home';
    renderApp();
  } catch (err) {
    console.error(err);
  }
}

function openSheet(pod: any) {
  state.selectedPod = pod;
  state.isSheetOpen = true;
  renderApp();
}

function closeSheet() {
  state.isSheetOpen = false;
  state.selectedPod = null;
  renderApp();
}

function openWizard() {
  state.isWizardOpen = true;
  state.wizardStep = 1;
  renderApp();
}

function closeWizard() {
  state.isWizardOpen = false;
  renderApp();
}

function wizardNext() {
  if (state.wizardStep < 4) {
    state.wizardStep++;
    renderApp();
  } else {
    // Launch Transaction Logic
    launchPod();
  }
}

function wizardPrev() {
  if (state.wizardStep > 1) {
    state.wizardStep--;
    renderApp();
  }
}

function launchPod() {
  console.log('Launching Pod Transaction...');
  // Logic from Track B will go here
}

function toggleWalletMenu() {
  state.isWalletMenuOpen = !state.isWalletMenuOpen;
  state.isNotificationsOpen = false;
  renderApp();
}

function toggleNotifications() {
  state.isNotificationsOpen = !state.isNotificationsOpen;
  state.isWalletMenuOpen = false;
  renderApp();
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
                  ${PremiumButton({ id: 'cta-create', label: 'Launch New Pod', variant: 'outline' })}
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
    case 'profile':
      return `
        <div class="max-w-4xl mx-auto space-y-12 py-10">
          <header class="flex justify-between items-center">
            <h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Account</h1>
          </header>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div class="glass p-12 rounded-[48px] border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-transparent flex flex-col items-center">
               <div class="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6">
                 <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
               </div>
               <div class="text-2xl font-bold mb-1 text-emerald-400">KYC Verified</div>
               <div class="text-xs text-white/40 uppercase font-black tracking-widest">Protocol Identity Confirmed</div>
            </div>

            <div class="glass p-12 rounded-[48px] flex flex-col items-center">
               <div class="text-6xl font-black font-outfit text-white mb-2">94</div>
               <div class="text-xs text-white/40 uppercase font-black mb-4 tracking-widest">Reputation Score</div>
            </div>
          </div>

          <div class="glass p-8 rounded-3xl space-y-4">
             <div class="text-xs text-white/20 uppercase font-black">Persistence Token</div>
             <div class="flex items-center gap-4 bg-white/5 p-4 rounded-xl border border-white/5">
                <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300"></div>
                <div class="flex-1 font-mono font-bold text-white select-all break-all overflow-hidden text-ellipsis">${state.address}</div>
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
  mount('sidebar', Sidebar({ address: state.address }));
  
  mount('navbar', `
    <div class="flex-1"></div>
    <div class="flex items-center gap-6 relative">
      <button id="notif-btn" class="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white/40 hover:text-white hover:border-white/20 transition-all relative">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <span class="absolute top-3 right-3 w-2 h-2 bg-emerald-500 rounded-full border-2 border-[#020617]"></span>
      </button>
      ${NotificationPanel({ 
        isOpen: state.isNotificationsOpen, 
        onClose: () => { state.isNotificationsOpen = false; renderApp(); } 
      })}

      ${state.address ? `
        <div id="wallet-trigger" class="flex items-center gap-4 glass px-5 py-2.5 rounded-2xl border-white/5 hover:border-white/10 transition-all cursor-pointer group">
          <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300"></div>
          <div class="flex flex-col text-left">
            <span class="text-[9px] text-white/30 uppercase font-black leading-none mb-0.5">Wallet</span>
            <span class="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">${state.address.slice(0, 4)}...${state.address.slice(-4)}</span>
          </div>
          <svg class="w-3 h-3 text-white/20 group-hover:text-emerald-400 transition-all" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 9l6 6 6-6"/></svg>
        </div>
        ${WalletMenu({ 
          address: state.address, 
          isOpen: state.isWalletMenuOpen, 
          onClose: () => { state.isWalletMenuOpen = false; renderApp(); },
          onDisconnect: handleDisconnect
        })}
      ` : `
        ${PremiumButton({ 
          id: 'connect-btn',
          label: 'Connect Wallet', 
          variant: 'primary' 
        })}
      `}
    </div>
  `);

  mount('main-content', getPageContent());

  // Overlays
  const appContainer = document.getElementById('app');
  let overlayMount = document.getElementById('overlay-mount');
  if (!overlayMount) {
    overlayMount = document.createElement('div');
    overlayMount.id = 'overlay-mount';
    appContainer?.appendChild(overlayMount);
  }
  
  mount('overlay-mount', `
    ${WalletSelector({ 
      isOpen: state.isWalletSelectorOpen, 
      onSelect: handleWalletSelection, 
      onClose: closeWalletSelector 
    })}
    ${CreationWizard({ 
      step: state.wizardStep, 
      isOpen: state.isWizardOpen, 
      onNext: wizardNext, 
      onPrev: wizardPrev, 
      onClose: closeWizard 
    })}
    <div id="sheet-mount"></div>
  `);

  mount('sheet-mount', SlidingSheet({
    title: state.selectedPod?.name || 'Pod Details',
    isOpen: state.isSheetOpen,
    onClose: closeSheet,
    content: `
      <div class="space-y-12">
        <div class="glass p-8 rounded-3xl border-emerald-500/20">
           <div class="text-xs text-white/20 uppercase font-black mb-4">Contribution Terms</div>
           <div class="grid grid-cols-2 gap-8">
              <div>
                <div class="text-sm text-white/40">Amount</div>
                <div class="text-2xl font-bold text-white">${state.selectedPod?.contribution}</div>
              </div>
              <div>
                <div class="text-sm text-white/40">Cycle</div>
                <div class="text-2xl font-bold text-white">${state.selectedPod?.cycle}</div>
              </div>
           </div>
        </div>
        ${SlotGrid({ slots: 10, occupiedCount: 4 })}
        <div class="pt-8 border-t border-white/5">
           ${PodChat()}
        </div>
      </div>
    `
  }));

  // Re-bind Event Listeners
  if (!state.address) {
    document.getElementById('connect-btn')?.addEventListener('click', openWalletSelector);
  } else {
    document.getElementById('wallet-trigger')?.addEventListener('click', toggleWalletMenu);
    document.getElementById('menu-disconnect')?.addEventListener('click', handleDisconnect);
    document.getElementById('wallet-menu-overlay')?.addEventListener('click', () => { state.isWalletMenuOpen = false; renderApp(); });
  }

  // Wizard Listeners
  if (state.isWizardOpen) {
    document.getElementById('wizard-next')?.addEventListener('click', wizardNext);
    document.getElementById('wizard-prev')?.addEventListener('click', wizardPrev);
    document.getElementById('close-wizard')?.addEventListener('click', closeWizard);
    document.getElementById('wizard-overlay')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeWizard(); });
  }

  if (state.isWalletSelectorOpen) {
    document.getElementById('close-selector')?.addEventListener('click', closeWalletSelector);
    document.getElementById('selector-overlay')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeWalletSelector(); });
    getDetectedWallets().forEach(w => {
       document.getElementById(`wallet-${w.id}`)?.addEventListener('click', () => handleWalletSelection(w.id));
    });
  }
  
  document.getElementById('notif-btn')?.addEventListener('click', toggleNotifications);
  document.getElementById('notif-overlay')?.addEventListener('click', () => { state.isNotificationsOpen = false; renderApp(); });
  document.getElementById('close-sheet')?.addEventListener('click', closeSheet);
  
  document.getElementById('cta-browse')?.addEventListener('click', () => window.location.hash = '#browse');
  document.getElementById('cta-create')?.addEventListener('click', openWizard);
  
  document.querySelectorAll('[id^="join-"]').forEach(btn => {
     btn.addEventListener('click', (e) => {
        const podName = (e.currentTarget as HTMLElement).id.split('join-')[1];
        openSheet({ name: podName, contribution: '1,000 USDC', cycle: '7 Days' });
     });
  });
}

// 6. Persistence & Discovery Watcher
window.addEventListener('hashchange', handleRoute);
window.addEventListener('wallet-standard:register-wallet', () => {
   if (state.isWalletSelectorOpen) renderApp();
});

async function initSession() {
  const savedId = await getSavedWalletId();
  if (savedId) {
    try {
      const address = await connectToWallet(savedId, true);
      state.address = address;
      renderApp();
    } catch (e) {
      renderApp();
    }
  } else {
    renderApp();
  }
}

initSession();
console.log('Infinite Rotation Universe v13.0 Initialized');
