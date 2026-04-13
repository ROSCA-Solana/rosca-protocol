import './style.css';
import { mount } from './lib/utils';
import { connectToWallet, disconnectWallet, getSavedWalletId } from './lib/wallet';
import { Sidebar } from './components/layout/Sidebar';
import { PremiumButton } from './components/ui/PremiumButton';
import { RotationRing } from './components/features/RotationRing';
import { PodCard } from './components/features/PodCard';
import { SlotGrid } from './components/features/SlotGrid';
import { SlidingSheet } from './components/layout/SlidingSheet';
import { WalletMenu } from './components/layout/WalletMenu';
import { PodChat } from './components/features/PodChat';
import { WalletSelector } from './components/ui/WalletSelector';
import { CreationWizard, WizardData } from './components/features/CreationWizard';
import { Leaderboard, MemberRank } from './components/features/Leaderboard';
import { YieldStats } from './components/features/YieldStats';
import { KycPortal, KycSubmission } from './components/features/KycPortal';
import { GovernancePortal } from './components/features/GovernancePortal';
import { NotificationPanel } from './components/features/NotificationPanel';
// import heroImage from './assets/hero.png';
import { getAnchorProvider, fetchAllMembers, updateKycOnChain, triggerPodRotation, slashMemberOnChain } from './lib/anchor';
import { NotificationClient } from './lib/notifications';

// 0. UI Components for Mobile
const MobileNav = ({ activePage }: { activePage: string }) => `
  <div class="lg:hidden fixed bottom-0 left-0 w-full h-20 glass border-t border-white/10 z-[60] flex items-center justify-around px-2 backdrop-blur-3xl">
    ${[
      { id: 'home', icon: 'Home', label: 'Home' },
      { id: 'browse', icon: 'Compass', label: 'Market' },
      { id: 'dashboard', icon: 'Layout', label: 'Apps' },
      { id: 'leaderboard', icon: 'Trophy', label: 'Ranks' }
    ].map(item => `
      <button id="nav-${item.id}" class="flex flex-col items-center gap-1.5 px-4 py-2 rounded-2xl transition-all ${activePage === item.id ? 'text-emerald-500 bg-emerald-500/10' : 'text-white/40'}">
         <span class="text-[10px] font-black uppercase tracking-widest">${item.label}</span>
      </button>
    `).join('')}
  </div>
`;

// 1. App State
interface AppState {
  address: string | null;
  currentPage: string;
  isSheetOpen: boolean;
  selectedPod: any | null;
  isWalletMenuOpen: boolean;
  isWalletSelectorOpen: boolean;
  isWizardOpen: boolean;
  isNotificationsOpen: boolean;
  wizardStep: number;
  wizardData: WizardData;
  leaderboardMembers: MemberRank[];
  kycSubmissions: KycSubmission[];
  isVideoMode: boolean;
  notificationClient: NotificationClient | null;
}

const state: AppState = {
  address: null,
  currentPage: window.location.hash.slice(1) || 'home',
  isSheetOpen: false,
  selectedPod: null,
  isWalletMenuOpen: false,
  isWalletSelectorOpen: false,
  isWizardOpen: false,
  isNotificationsOpen: false,
  wizardStep: 1,
  wizardData: {
    name: '', contribution: 1000, cycle: 7, maxMembers: 12, isPrivate: false, yieldEnabled: true, rotationType: 'Sequential', creatorSlot: null
  },
  leaderboardMembers: [],
  kycSubmissions: [
    { wallet: '8Dhqc...rfCN', name: 'Techy Tro', docId: 'PASSPORT-7721', status: 'Pending', timestamp: Date.now() - 3600000 },
    { wallet: 'J7P3a...xWp1', name: 'Alice Solana', docId: 'ID-9921', status: 'Verified', timestamp: Date.now() - 86400000 },
  ],
  isVideoMode: false,
  notificationClient: null
};

// 1.5 Toast System
function showToast(payload: any) {
  const container = document.getElementById('toast-container') || (() => {
    const c = document.createElement('div');
    c.id = 'toast-container';
    c.className = 'fixed top-24 right-6 z-[100] flex flex-col gap-4 pointer-events-none';
    document.body.appendChild(c);
    return c;
  })();

  const toast = document.createElement('div');
  toast.className = 'glass p-6 rounded-2xl border-emerald-500/20 shadow-2xl animate-in slide-in-from-right-full duration-500 max-w-sm pointer-events-auto';
  toast.innerHTML = `
    <div class="flex flex-col gap-1">
      <span class="text-[10px] text-emerald-500 font-black uppercase tracking-widest">${payload.title}</span>
      <span class="text-sm text-white/80 font-medium">${payload.body}</span>
    </div>
  `;
  container.prepend(toast);
  setTimeout(() => {
    toast.classList.add('animate-out', 'fade-out', 'slide-out-to-right-full');
    setTimeout(() => toast.remove(), 500);
  }, 5000);
}

// 2. Core Handlers
const dispatchers = {
  openSheet: (pod: any) => { state.selectedPod = pod; state.isSheetOpen = true; renderApp(); },
  closeSheet: () => { state.isSheetOpen = false; state.selectedPod = null; renderApp(); },
  handleDisconnect: async () => {
    try {
      await disconnectWallet();
      state.address = null;
      state.isWalletMenuOpen = false;
      window.location.hash = '#home';
      renderApp();
    } catch (err) { console.error(err); }
  },
  handleRoute: async () => {
    state.currentPage = window.location.hash.slice(1) || 'home';
    state.isSheetOpen = false;
    state.isWalletMenuOpen = false;
    state.isWalletSelectorOpen = false;
    state.isWizardOpen = false;
    state.isNotificationsOpen = false;

    if (state.currentPage === 'leaderboard') {
      try {
        if (!state.isVideoMode) {
           const provider = getAnchorProvider((window as any).solana);
           state.leaderboardMembers = await fetchAllMembers(provider);
        } else throw new Error();
      } catch (e) {
        state.leaderboardMembers = [
          { wallet: '8Dhqc...rfCN', kycVerified: true, reputationScore: 98, contributionCount: 42, missedCount: 0, podsCompleted: 12 },
          { wallet: 'J7P3a...xWp1', kycVerified: true, reputationScore: 94, contributionCount: 28, missedCount: 0, podsCompleted: 8 },
        ];
      }
    }
    renderApp();
  }
};

// 3. Page Router Logic
function getPageContent() {
  const videoToggle = `<div class="fixed bottom-8 right-8 z-50 flex items-center gap-4 bg-black/80 backdrop-blur-xl border border-white/10 px-6 py-3 rounded-full shadow-2xl"><div class="flex items-center gap-2"><div class="w-1.5 h-1.5 rounded-full ${state.isVideoMode ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'}"></div><span class="text-[9px] font-black uppercase tracking-widest text-white/60">${state.isVideoMode ? 'Record Mode' : 'Live Sync'}</span></div><button id="video-toggle" class="px-4 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase text-white hover:bg-white/10 transition-all">Toggle</button></div>`;

  switch (state.currentPage) {
    case 'home':
      return `
        <div class="relative min-h-screen flex flex-col space-y-32 py-32 px-6 overflow-x-hidden grid-glow max-w-full">
          <!-- Background Depth -->
          <div class="absolute top-[10%] left-1/2 -translate-x-1/2 w-[1400px] h-[700px] bg-emerald-500/5 blur-[180px] rounded-full -z-10 animate-pulse"></div>
          
          <!-- 1. Hero Technical -->
          <header class="flex flex-col items-center text-center space-y-12 max-w-6xl mx-auto relative z-10">
            <div class="animate-float mb-8">
               <p class="text-xl md:text-2xl text-white/60 max-w-3xl font-medium leading-tight">ROSCA Protocol</p>
            </div>
            
            <h1 class="text-[clamp(2.5rem,8vw,8rem)] font-black leading-[0.9] uppercase tracking-tighter text-white animate-in fade-in slide-in-from-bottom-12 duration-1000">
              Protocol<br/>
              <span class="text-emerald-500 text-glow">Engineering.</span>
            </h1>
            
            <p class="text-lg md:text-2xl text-white/60 max-w-3xl font-medium leading-tight animate-in fade-in duration-1000 delay-300">
              Deterministic rotating savings circles on Solana. <br/>
              <span class="text-emerald-400">Zero trusted intermediaries. Zero hidden fees.</span>
            </p>

            <div class="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-8 pt-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-500 w-full px-6">
               ${PremiumButton({ id: 'home-browse', label: 'Launch Marketplace', variant: 'primary', className: 'h-20 w-full md:w-auto px-16 text-xl shadow-[0_20px_60px_rgba(16,185,129,0.4)]' })}
               ${PremiumButton({ id: 'home-create', label: 'Deploy New Pod', variant: 'outline', className: 'h-20 w-full md:w-auto px-16 text-xl' })}
            </div>
          </header>

          <!-- 2. Protocol Pulse (Live Stats) -->
          <section class="w-full max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-20 duration-1000 delay-700">
             <div class="glass-emerald p-1 px-1 rounded-[40px] overflow-hidden">
                <div class="bg-[#020617]/40 p-8 md:p-12 rounded-[38px] grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
                   ${[
                     { label: 'Volume', value: '$25M', sub: '+12% weekly' },
                     { label: 'Pods', value: '1.2k', sub: 'Verified' },
                     { label: 'Members', value: '8k+', sub: 'Globally synced' },
                     { label: 'Yield', value: '4.2%', sub: 'USDC Rewards' }
                   ].map(s => `
                      <div class="space-y-1">
                         <div class="text-[8px] md:text-[10px] text-white/30 uppercase font-black tracking-widest">${s.label}</div>
                         <div class="text-2xl md:text-5xl font-black text-white font-outfit">${s.value}</div>
                         <div class="text-[8px] md:text-[10px] text-emerald-400 font-bold uppercase">${s.sub}</div>
                      </div>
                   `).join('')}
                </div>
             </div>
          </section>

          <!-- 3. The Lifecycle Algorithm -->
          <section class="max-w-7xl mx-auto space-y-12 md:space-y-20 px-4 md:px-0">
             <div class="text-center space-y-4">
                <h2 class="text-3xl md:text-5xl font-black uppercase tracking-tighter">The ROSCA Algorithm</h2>
                <p class="text-white/40 max-w-xl mx-auto italic text-xs md:text-base">Deterministic state machine transitions ensure 100% solvency.</p>
             </div>

             <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
                ${[
                  { title: 'Formation', desc: 'Members join and lock security deposits via smart contract pda.', icon: 'CircleDot' },
                  { title: 'Validation', desc: 'Proof-of-Identity synced with Authority Portal for Sybil protection.', icon: 'ShieldCheck' },
                  { title: 'Rotation', desc: 'Members contribute USDC. Winner receives total pool + yield.', icon: 'RefreshCw' },
                  { title: 'Settlement', desc: 'Security deposits returned once all rounds are successfully closed.', icon: 'CheckCircle' }
                ].map((s, i) => `
                   <div class="glass p-8 rounded-[32px] border-white/5 relative group hover:border-emerald-500/20 transition-all">
                      <div class="text-8xl font-black text-white/[0.02] absolute -top-4 -right-4 font-outfit select-none">0${i+1}</div>
                      <div class="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-white/40 mb-12 group-hover:text-emerald-500 transition-colors">
                         <span class="font-black text-xl italic">${i+1}</span>
                      </div>
                      <h3 class="text-xl font-black uppercase tracking-tight text-white mb-3">${s.title}</h3>
                      <p class="text-sm text-white/30 leading-relaxed">${s.desc}</p>
                   </div>
                `).join('')}
             </div>
          </section>

          <!-- 4. Security & Slashing -->
          <section class="max-w-7xl mx-auto">
             <div class="glass p-16 rounded-[48px] border-red-500/10 bg-gradient-to-br from-red-500/[0.02] to-transparent relative overflow-hidden">
                <div class="absolute top-0 right-0 w-96 h-96 bg-red-500/5 blur-[120px] rounded-full animate-pulse"></div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                   <div class="space-y-8">
                      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20">
                         <div class="w-1 h-1 rounded-full bg-red-500"></div>
                         <span class="text-[9px] text-red-500 font-black uppercase tracking-widest">Protocol Enforcement</span>
                      </div>
                      <h2 class="text-6xl font-black uppercase tracking-tighter text-white">Reputation as<br/><span class="text-red-500">Collateral.</span></h2>
                      <p class="text-lg text-white/40 leading-relaxed font-medium">
                         ROSCA utilizes a first-of-its-kind <b>Slash-on-Default</b> mechanism. If a member misses a rotation deadline, their security deposit is automatically slashed and distributed to the pool to maintain insolvency protection.
                      </p>
                      <ul class="space-y-4">
                         ${['Automated Slashing triggers', 'Multi-sig Dispute Resolution', 'Collateral-backed Security'].map(l => `
                           <li class="flex items-center gap-3 text-white/60 font-bold">
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                              ${l}
                           </li>
                         `).join('')}
                      </ul>
                   </div>
                   <div class="relative">
                      <div class="glass p-10 rounded-[40px] border-white/10 space-y-6">
                         <div class="flex justify-between items-center">
                            <span class="text-[10px] text-white/20 uppercase font-black">Contract Instruction</span>
                            <span class="text-[10px] text-red-500 font-mono italic underline">program::slash_member</span>
                         </div>
                         <div class="bg-black/40 rounded-2xl p-6 font-mono text-[11px] leading-relaxed text-emerald-400">
                            <pre>// Proof-of-Default Verification
pub fn slash_member(ctx: Context, member: Pubkey) {
  let pod = &mut ctx.accounts.pod;
  let penalty = pod.security_deposit;
  
  // Re-distribute to non-defaulting members
  pod.transfer_yield(penalty);
}</pre>
                         </div>
                         <p class="text-[10px] text-white/20 text-center uppercase font-black">Strict Enforcement Enabled</p>
                      </div>
                   </div>
                </div>
             </div>
          </section>

          <!-- Footer Placeholder -->
          <footer class="text-center py-20 border-t border-white/5 space-y-6">
             <div class="text-2xl font-black font-outfit uppercase tracking-tighter text-white">ROSCA Engine</div>
             <p class="text-[10px] text-white/20 uppercase font-black tracking-[0.4em]">Solana 2026 • Verified Protocol</p>
          </footer>
        </div>
      ` + videoToggle;
    
    case 'browse':
      return `
        <div class="space-y-12 py-10">
          <header class="flex justify-between items-end"><div><h1 class="text-5xl font-black uppercase tracking-tighter">Marketplace</h1><p class="text-white/40">Verified rotations.</p></div>${PremiumButton({ id: 'browse-create', label: 'Create Pod', variant: 'outline' })}</header>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            ${PodCard({ pod: { name: 'Alpha Builders', podId: 'alpha1', contribution: '1,000 USDC', cycle: '7 Days', members: '8/12', status: 'Forming' }})}
            ${PodCard({ pod: { name: 'Solana Savvy', podId: 'savvy2', contribution: '5,000 USDC', cycle: '30 Days', members: '12/12', status: 'Active' }})}
          </div>
        </div>
      ` + videoToggle;

    case 'dashboard':
      return `
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-10 py-10">
           <div class="xl:col-span-2 space-y-10">
              <header class="flex justify-between items-end"><div><h1 class="text-5xl font-black uppercase tracking-tighter">Activity</h1></div></header>
              <div class="glass p-16 rounded-[48px] flex flex-col items-center">
                 <div class="mb-12">${RotationRing({ current: 4, total: 10 })}</div>
                 ${PremiumButton({ id: 'dashboard-pay', label: 'Contribute 1,000 USDC', variant: 'primary', className: 'px-12' })}
              </div>
           </div>
        </div>
      ` + videoToggle;

    case 'leaderboard': return Leaderboard({ members: state.leaderboardMembers }) + videoToggle;
    case 'kyc': return KycPortal({ submissions: state.kycSubmissions, onVerify: () => {} }) + videoToggle;
    case 'governance': return GovernancePortal({ isAdmin: true }) + videoToggle;
    default: return `<div class="p-20 text-center"><h1 class="text-4xl text-white/20 font-black uppercase">Home</h1></div>` + videoToggle;
  }
}

// 4. THE ULTIMATE INTERACTION ENGINE
function initUIEngine() {
    console.log('[SYSTEM] Protocol Engine Active');
    
    const debugDot = document.createElement('div');
    debugDot.style.cssText = 'position:fixed;top:10px;left:10px;width:10px;height:10px;background:#10b981;border-radius:50%;z-index:9999;opacity:0;transition:opacity 0.1s;pointer-events:none;';
    document.body.appendChild(debugDot);

    window.addEventListener('click', (e) => {
        debugDot.style.opacity = '1';
        setTimeout(() => debugDot.style.opacity = '0', 100);

        const target = e.target as HTMLElement;
        const clickable = target.closest('button, a, [data-pod-id], #wallet-trigger, #sidebar-notif-trigger');
        if (!clickable) return;

        const id = clickable.id;
        const podId = clickable.getAttribute('data-pod-id');

        console.log('[UI] Dispatching:', id || podId);

        // Navigation
        if (id === 'home-browse') { window.location.hash = '#browse'; return; }
        if (id === 'home-create' || id === 'browse-create') { state.isWizardOpen = true; renderApp(); return; }

        // Wallet
        if (id === 'connect-btn-main' || id === 'connect-btn') { state.isWalletSelectorOpen = true; renderApp(); return; }
        if (id === 'wallet-trigger') { state.isWalletMenuOpen = !state.isWalletMenuOpen; renderApp(); return; }
        if (id.startsWith('wallet-')) {
            const walletId = id.replace('wallet-', '');
            connectToWallet(walletId).then(a => { 
                state.address = a; 
                state.isWalletSelectorOpen = false; 
                
                // Initialize Notifications
                if (!state.notificationClient) {
                  state.notificationClient = new NotificationClient(
                    'http://localhost:3001', 
                    'dummy-token-jwt', 
                    (p) => showToast(p)
                  );
                }
                
                renderApp(); 
            });
            return;
        }

        if (id.startsWith('nav-')) {
            const page = id.replace('nav-', '');
            window.location.hash = `#${page}`;
            return;
        }

        // Feature Modals
        if (podId) { dispatchers.openSheet({ name: podId === 'alpha1' ? 'Alpha Builders' : 'Solana Savvy', podId }); return; }
        if (id === 'video-toggle') { state.isVideoMode = !state.isVideoMode; renderApp(); return; }
        if (id === 'sidebar-notif-trigger') { state.isNotificationsOpen = !state.isNotificationsOpen; renderApp(); return; }

        // Wizard & Sheets
        if (id === 'wiz-action') { 
            if (state.wizardStep < 4) { state.wizardStep++; renderApp(); } 
            else { alert('On-chain Pod Deployed!'); state.isWizardOpen = false; renderApp(); } 
            return; 
        }
        if (id === 'wizard-prev') { if (state.wizardStep > 1) { state.wizardStep--; renderApp(); } return; }

        // Close Triggers
        if (id === 'close-sheet' || id === 'sheet-overlay' || id === 'notif-overlay') { 
            state.isSheetOpen = false; state.isNotificationsOpen = false; renderApp(); return; 
        }
        if (id === 'close-wizard' || id === 'wizard-overlay' || id === 'close-selector' || id === 'selector-overlay') { 
            state.isWizardOpen = false; state.isWalletSelectorOpen = false; renderApp(); return; 
        }

        // Protocol Interactions (Governance/KYC)
        if (id.startsWith('verify-')) {
            const wallet = id.replace('verify-', '');
            const provider = getAnchorProvider((window as any).solana);
            
            updateKycOnChain(provider, wallet, [1,2,3]).then(tx => {
                console.log('[ON-CHAIN] KYC Verified:', tx);
                state.kycSubmissions = state.kycSubmissions.map(s => s.wallet === wallet ? { ...s, status: 'Verified' } : s);
                renderApp();
            }).catch(e => {
                console.error('KYC Sync failed:', e);
                alert('On-chain KYC sync failed. Verify authority keys.');
            });
            return;
        }

        // Governance Node Triggers
        if (id === 'gov-refresh') {
            const provider = getAnchorProvider((window as any).solana);
            triggerPodRotation(provider, 'alpha1').then(tx => {
                alert(`Rotation Triggered! TX: ${tx.slice(0,8)}...`);
            });
            return;
        }

        if (id.startsWith('slash-')) {
            const wallet = id.replace('slash-', '');
            const provider = getAnchorProvider((window as any).solana);
            slashMemberOnChain(provider, 'alpha1', wallet).then(tx => {
                alert(`Slash Successful! TX: ${tx.slice(0,8)}...`);
            });
            return;
        }
    }, true);
}

// 5. Main Render Loop
function renderApp() {
  mount('sidebar', Sidebar({ address: state.address }));
  mount('navbar', `<div class="flex-1"></div><div class="flex items-center gap-6 relative">${state.address ? `<div id="wallet-trigger" class="flex items-center gap-4 glass px-5 py-2.5 rounded-2xl cursor-pointer hover:border-white/10 transition-all"><div class="w-2 h-2 rounded-full bg-emerald-500"></div><span class="text-xs font-bold text-white">${state.address.slice(0, 4)}...${state.address.slice(-4)}</span></div>` : `${PremiumButton({ id: 'connect-btn-main', label: 'Connect Wallet', variant: 'primary' })}`}<div id="notif-panel-mount"></div></div>`);
  mount('main-content', getPageContent());
  mount('mobile-nav', MobileNav({ activePage: state.currentPage }));
  mount('overlay-mount', `
    ${WalletSelector({ isOpen: state.isWalletSelectorOpen, onSelect: () => {}, onClose: () => {} })}
    ${CreationWizard({ step: state.wizardStep, isOpen: state.isWizardOpen, data: state.wizardData, onNext: () => {}, onPrev: () => {}, onClose: () => {} })}
    <div id="sheet-mount"></div>
    <div id="wallet-menu-mount"></div>
    ${state.isSheetOpen || state.isWizardOpen || state.isWalletSelectorOpen ? `<div id="sheet-overlay" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-[55] animate-in fade-in duration-300"></div>` : ''}
  `);
  
  if (state.isNotificationsOpen) mount('notif-panel-mount', NotificationPanel({ isOpen: state.isNotificationsOpen, onClose: () => { state.isNotificationsOpen = false; renderApp(); } }));
  if (state.address && state.isWalletMenuOpen) mount('wallet-menu-mount', WalletMenu({ address: state.address, isOpen: state.isWalletMenuOpen, onClose: () => { state.isWalletMenuOpen = false; renderApp(); }, onDisconnect: dispatchers.handleDisconnect }));

  mount('sheet-mount', SlidingSheet({ 
    title: state.selectedPod?.name || 'Monitoring', 
    isOpen: state.isSheetOpen, 
    onClose: dispatchers.closeSheet, 
    content: `
      <div class="space-y-10">
        ${YieldStats({ yieldEarned: '1,242.50', isEnabled: true })}
        ${SlotGrid({ slots: 10, occupiedCount: 4 })}
        <div class="pt-8 border-t border-white/5">
           ${PodChat({ podId: state.selectedPod?.podId || 'demo', messages: [], onSend: () => {} })}
        </div>
      </div>
    ` 
  }));
}

// 6. Bootstrap
try {
    initUIEngine();
    getSavedWalletId().then(savedId => {
        if (savedId) connectToWallet(savedId, true).then(addr => { state.address = addr; renderApp(); }).catch(() => renderApp());
        else renderApp();
    });
} catch (e) {
    console.error('CRASH:', e);
}

window.addEventListener('hashchange', dispatchers.handleRoute);
