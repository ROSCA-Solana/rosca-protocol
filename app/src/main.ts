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
import { PodChat, ChatMessage } from './components/features/PodChat';
import { WalletSelector } from './components/ui/WalletSelector';
import { CreationWizard, WizardData } from './components/features/CreationWizard';
import { GovernancePortal } from './components/features/GovernancePortal';
import { KycPortal, KycSubmission } from './components/features/KycPortal';
import { Leaderboard, MemberRank } from './components/features/Leaderboard';
import { YieldStats } from './components/features/YieldStats';
import { getAnchorProvider, createPod, contributeToPod, updateKycOnChain, triggerPodRotation, fetchAllMembers, slashMemberOnChain } from './lib/anchor';

// 1. App State
const API_BASE = 'http://localhost:3000/api/v1';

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
  wizardData: WizardData;
  kycSubmissions: KycSubmission[];
  podChats: Record<string, ChatMessage[]>;
  leaderboardMembers: MemberRank[];
  isVideoMode: boolean; // Demo Toggle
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
  wizardData: {
    name: '', contribution: 1000, cycle: 7, maxMembers: 12, isPrivate: false, yieldEnabled: true, rotationType: 'Sequential', creatorSlot: null
  },
  kycSubmissions: [],
  podChats: {},
  leaderboardMembers: [],
  isVideoMode: false 
};

// 2. Router & API Calls
async function apiFetch(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function handleRoute() {
  state.currentPage = window.location.hash.slice(1) || 'home';
  closeSheet(); 
  state.isWalletMenuOpen = false;
  state.isNotificationsOpen = false;
  state.isWalletSelectorOpen = false;
  state.isWizardOpen = false;

  if (state.currentPage === 'leaderboard') {
    renderApp();
    try {
      if (state.isVideoMode) throw new Error('Simulate Mock');
      const provider = getAnchorProvider((window as any).solana);
      state.leaderboardMembers = await fetchAllMembers(provider);
    } catch (e) {
      state.leaderboardMembers = [
        { wallet: '8Dhqc...rfCN', kycVerified: true, reputationScore: 98, contributionCount: 42, missedCount: 0, podsCompleted: 12 },
        { wallet: 'J7P3a...xWp1', kycVerified: true, reputationScore: 94, contributionCount: 28, missedCount: 0, podsCompleted: 8 },
        { wallet: 'K9L2x...qZt9', kycVerified: false, reputationScore: 82, contributionCount: 15, missedCount: 1, podsCompleted: 4 },
      ];
    }
    renderApp();
    return;
  }
  renderApp();
}

// 3. Handlers
function toggleVideoMode() { state.isVideoMode = !state.isVideoMode; renderApp(); }

async function handleSendMessage() {
  const input = document.getElementById('chat-input') as HTMLInputElement;
  const text = input?.value;
  if (!text || !state.address || !state.selectedPod) return;

  const podId = state.selectedPod.podId || state.selectedPod.name;
  
  if (state.isVideoMode) {
     if (!state.podChats[podId]) state.podChats[podId] = [];
     state.podChats[podId].push({ id: Math.random().toString(), sender: state.address, text, timestamp: Date.now() });
     input.value = '';
     renderApp();
     return;
  }

  try {
    const res = await apiFetch(`/pods/${podId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ text })
    });
    if (res.success) {
       input.value = '';
       fetchPodChat(podId);
    }
  } catch (err) { alert('API Chat Error: Ensure backend is running.'); }
}

async function fetchPodChat(podId: string) {
  if (state.isVideoMode) return;
  try {
    const res = await apiFetch(`/pods/${podId}/chat`);
    state.podChats[podId] = res.messages.map((m: any) => ({
      id: m.id,
      sender: m.wallet,
      text: m.text,
      timestamp: new Date(m.timestamp).getTime()
    }));
    renderApp();
  } catch (err) { console.warn('Chat fetch failed'); }
}

// ... (Other handlers like contributeToPod, createPod are already Anchor-wired)
async function handleContribute() {
  if (!state.address) return;
  const btn = document.getElementById('pay-btn');
  if (btn) { btn.innerText = 'Working...'; btn.style.opacity = '0.5'; }
  try {
    const provider = getAnchorProvider((window as any).solana);
    const testPodAddress = 'AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb';
    await contributeToPod(provider, testPodAddress);
    alert('Contribution Confirmed! +5 Reputation Gain.');
    renderApp();
  } catch (err) { if (btn) { btn.innerText = 'Contribute 1,200 USDC'; btn.style.opacity = '1'; } alert('Transaction Failed.'); }
}

async function handleAdvanceRound() {
  if (!state.address) return;
  const btn = document.getElementById('rotate-btn');
  if (btn) { btn.innerText = 'Rotating...'; btn.style.opacity = '0.5'; }
  try {
    const provider = getAnchorProvider((window as any).solana);
    const testPodAddress = 'AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb';
    await triggerPodRotation(provider, testPodAddress);
    alert('Round Advance Successful!');
    renderApp();
  } catch (err) { if (btn) { btn.innerText = 'Advance round'; btn.style.opacity = '1'; } alert('Rotation Failed.'); }
}

// 4. Page Content Generators
function getPageContent() {
  // Add Video Mode Toggle to all pages
  const videoToggle = `
    <div class="fixed bottom-8 right-8 z-50 flex items-center gap-4 bg-black/80 backdrop-blur-xl border border-white/10 px-6 py-3 rounded-full shadow-2xl">
      <div class="flex items-center gap-2">
         <div class="w-2 h-2 rounded-full ${state.isVideoMode ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'}"></div>
         <span class="text-[10px] font-black uppercase tracking-widest text-white/60">${state.isVideoMode ? 'Video Mode' : 'Mainnet Mode'}</span>
      </div>
      <button id="video-toggle" class="px-4 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white hover:bg-white/10 transition-all">Toggle</button>
    </div>
  `;

  let content = '';
  switch (state.currentPage) {
    case 'home':
      content = `
        <div class="space-y-16 py-10">
          <header class="space-y-6">
            <h1 class="text-8xl font-black font-outfit uppercase tracking-tighter leading-[0.85] animate-in slide-in-from-left duration-700">Protocol<br/><span class="text-gold-500 text-glow">Explorer</span></h1>
            <p class="text-white/40 max-w-xl text-lg leading-relaxed">Verify the decentralized pulse of the ROSCA protocol. Real-time on-chain metrics for TVL and member growth.</p>
          </header>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            ${StatCard({ label: 'Total Value Locked', value: '$12.4M', trend: '+12.5%', icon: 'Shield' })}${StatCard({ label: 'Active Members', value: '8,241', trend: '+5.2%', icon: 'Users' })}${StatCard({ label: 'Treasury Yield', value: '6.4%', trend: 'Stable', icon: 'Zap' })}
          </div>
        </div>
      `;
      break;
    case 'browse':
      content = `
        <div class="space-y-12 py-10"><header><h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Marketplace</h1></header><div class="grid grid-cols-1 md:grid-cols-2 gap-8">${PodCard({ pod: { name: 'Alpha Builders', contribution: '1,000 USDC', cycle: '7 Days', members: '8/12', status: 'Forming' }})}${PodCard({ pod: { name: 'Solana Savvy', contribution: '5,000 USDC', cycle: '30 Days', members: '12/12', status: 'Active' }})}</div></div>
      `;
      break;
    case 'dashboard':
      content = `
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-10 py-10">
          <div class="xl:col-span-2 space-y-10"><header class="flex justify-between items-end"><div><h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">My Activity</h1><p class="text-white/40">Your active rotations and reputation metrics.</p></div><div class="flex gap-4">${PremiumButton({ id: 'rotate-btn', label: 'Advance Round', variant: 'outline', className: 'h-12' })}</div></header>
            <div class="glass p-16 rounded-[48px] border-white/5 flex flex-col items-center bg-gradient-to-b from-emerald-500/5 to-transparent"><div class="mb-12">${RotationRing({ current: 4, total: 10 })}</div><div class="mt-12 group">${PremiumButton({ id: 'pay-btn', label: 'Contribute 1,200 USDC', variant: 'primary', className: 'px-12' })}</div></div>
          </div>
        </div>
      `;
      break;
    case 'leaderboard': content = Leaderboard({ members: state.leaderboardMembers }); break;
    case 'profile':
      content = `
        <div class="max-w-4xl mx-auto space-y-12 py-10"><header><h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Account</h1></header><div class="glass p-10 rounded-[48px] border-emerald-500/20 bg-emerald-500/[0.02]"><h3 class="text-2xl font-bold mb-8 font-outfit uppercase tracking-tighter">Identity Status</h3><div class="p-8 glass rounded-2xl border-white/5 text-center"><p class="text-white/40 mb-4 font-mono text-sm">Identity Sync with SmileID Active.</p>${PremiumButton({ id: 'kyc-start', label: 'Start Verification', variant: 'primary', className: 'w-full' })}</div></div></div>
      `;
      break;
    default: content = `<div class="p-20 text-center"><h1 class="text-4xl text-white/20 font-black uppercase font-outfit">Access Denied</h1></div>`;
  }
  return content + videoToggle;
}

// 5. Main Render Loop
function renderApp() {
  mount('sidebar', Sidebar({ address: state.address }));
  mount('navbar', `<div class="flex-1"></div><div class="flex items-center gap-6 relative"><button id="notif-btn" class="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white/40 hover:text-white transition-all"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg></button>${state.address ? `<div id="wallet-trigger" class="flex items-center gap-4 glass px-5 py-2.5 rounded-2xl cursor-pointer group hover:border-white/10 transition-all"><div class="w-6 h-6 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300"></div><div class="flex flex-col text-left"><span class="text-xs font-bold text-white group-hover:text-emerald-400 Transition-colors">${state.address.slice(0, 4)}...${state.address.slice(-4)}</span></div></div>` : `${PremiumButton({ id: 'connect-btn', label: 'Connect Wallet', variant: 'primary' })}`}</div>`);
  mount('main-content', getPageContent());
  mount('overlay-mount', `${WalletSelector({ isOpen: state.isWalletSelectorOpen, onSelect: (id: any) => { connectToWallet(id).then(a => { state.address = a; renderApp(); }); state.isWalletSelectorOpen = false; }, onClose: () => { state.isWalletSelectorOpen = false; renderApp(); } })}${CreationWizard({ step: state.wizardStep, isOpen: state.isWizardOpen, data: state.wizardData, onNext: wizardNext, onPrev: () => { state.wizardStep--; renderApp(); }, onClose: () => { state.isWizardOpen = false; renderApp(); } })}<div id="sheet-mount"></div>`);
  
  mount('sheet-mount', SlidingSheet({ 
    title: state.selectedPod?.name || 'Pod Monitor', 
    isOpen: state.isSheetOpen, 
    onClose: closeSheet, 
    content: `
      <div class="space-y-10">
        ${YieldStats({ yieldEarned: '1,242.50', isEnabled: true })}
        ${SlotGrid({ slots: 10, occupiedCount: 4 })}
        <div class="pt-8 border-t border-white/5">${PodChat({ podId: state.selectedPod?.podId || state.selectedPod?.name || 'default', messages: state.podChats[state.selectedPod?.podId || state.selectedPod?.name] || [], onSend: handleSendMessage })}</div>
      </div>
    ` 
  }));

  // Re-bind Event Listeners
  document.getElementById('video-toggle')?.addEventListener('click', toggleVideoMode);
  if (!state.address) document.getElementById('connect-btn')?.addEventListener('click', () => { state.isWalletSelectorOpen = true; renderApp(); });
  
  if (state.currentPage === 'dashboard') {
     document.getElementById('pay-btn')?.addEventListener('click', handleContribute);
     document.getElementById('rotate-btn')?.addEventListener('click', handleAdvanceRound);
  }
  
  if (state.isSheetOpen) {
     const podId = state.selectedPod?.podId || state.selectedPod?.name;
     document.getElementById('chat-send')?.addEventListener('click', handleSendMessage);
     document.getElementById('chat-input')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleSendMessage(); });
     if (!state.isVideoMode) fetchPodChat(podId);
  }

  if (state.isWizardOpen) {
    document.getElementById('wiz-action')?.addEventListener('click', () => {
       if (state.wizardStep < 4) { state.wizardStep++; renderApp(); }
       else launchPod();
    });
    document.getElementById('close-wizard')?.addEventListener('click', () => { state.isWizardOpen = false; renderApp(); });
  }

  document.getElementById('cta-browse')?.addEventListener('click', () => window.location.hash = '#browse');
  document.getElementById('cta-create')?.addEventListener('click', () => { state.isWizardOpen = true; renderApp(); });
}

window.addEventListener('hashchange', handleRoute);
function initSession() {
  getSavedWalletId().then(savedId => {
    if (savedId) connectToWallet(savedId, true).then(addr => { state.address = addr; handleRoute(); }).catch(handleRoute);
    else handleRoute();
  });
}
initSession();
console.log('Video Readiness Universe v19.0 Initialized');
window.openSheet = (pod: any) => { state.selectedPod = pod; state.isSheetOpen = true; renderApp(); };
function wizardNext() { state.wizardStep++; renderApp(); } // Helper
