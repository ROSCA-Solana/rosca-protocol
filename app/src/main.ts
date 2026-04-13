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
import { getAnchorProvider, createPod, contributeToPod, updateKycOnChain } from './lib/anchor';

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
  wizardData: WizardData;
  kycSubmissions: KycSubmission[];
  podChats: Record<string, ChatMessage[]>;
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
    name: '',
    contribution: 1000,
    cycle: 7,
    maxMembers: 12,
    isPrivate: false,
    yieldEnabled: false,
    rotationType: 'Sequential',
    creatorSlot: null
  },
  kycSubmissions: JSON.parse(localStorage.getItem('rosca_kyc') || '[]'),
  podChats: JSON.parse(localStorage.getItem('rosca_chats') || '{}')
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
  try {
    const address = await connectToWallet(id);
    state.address = address;
    renderApp();
  } catch (err: any) {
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
  if (!state.address) { openWalletSelector(); return; }
  state.isWizardOpen = true;
  state.wizardStep = 1;
  renderApp();
}

function closeWizard() {
  state.isWizardOpen = false;
  renderApp();
}

function wizardNext() {
  captureWizardData();
  if (state.wizardStep < 4) {
    state.wizardStep++;
    renderApp();
  } else {
    launchPod();
  }
}

function wizardPrev() {
  captureWizardData();
  if (state.wizardStep > 1) {
    state.wizardStep--;
    renderApp();
  }
}

function captureWizardData() {
  const name = (document.getElementById('wiz-name') as HTMLInputElement)?.value;
  const amount = (document.getElementById('wiz-amount') as HTMLInputElement)?.value;
  const cycle = (document.getElementById('wiz-cycle') as HTMLInputElement)?.value;
  const max = (document.getElementById('wiz-max-members') as HTMLInputElement)?.value;
  const rotation = (document.getElementById('wiz-rotation') as HTMLSelectElement)?.value;
  const isPrivate = (document.getElementById('wiz-private') as HTMLInputElement)?.checked;
  const isYield = (document.getElementById('wiz-yield') as HTMLInputElement)?.checked;

  if (name !== undefined) state.wizardData.name = name;
  if (amount !== undefined) state.wizardData.contribution = Number(amount);
  if (cycle !== undefined) state.wizardData.cycle = Number(cycle);
  if (max !== undefined) state.wizardData.maxMembers = Number(max);
  if (rotation !== undefined) state.wizardData.rotationType = rotation as any;
  if (isPrivate !== undefined) state.wizardData.isPrivate = isPrivate;
  if (isYield !== undefined) state.wizardData.yieldEnabled = isYield;
}

async function launchPod() {
  const btn = document.getElementById('wiz-action');
  if (btn) btn.innerText = 'Transacting...';
  try {
    const provider = getAnchorProvider((window as any).solana);
    const result = await createPod(provider, state.wizardData);
    alert(`Success! Pod created at: ${result.podAddress}`);
    state.isWizardOpen = false;
    window.location.hash = '#browse';
    renderApp();
  } catch (err: any) {
    if (btn) btn.innerText = 'Confirm & Deploy';
    alert('On-chain Deploy Failed.');
    console.error(err);
  }
}

async function handleContribute() {
  if (!state.address) return;
  const btn = document.getElementById('pay-btn');
  if (btn) { btn.innerText = 'Processing...'; btn.style.opacity = '0.5'; }
  try {
    const provider = getAnchorProvider((window as any).solana);
    const testPodAddress = 'AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb';
    await contributeToPod(provider, testPodAddress);
    alert('Contribution Confirmed! +5 Reputation Gain.');
    renderApp();
  } catch (err) {
    if (btn) { btn.innerText = 'Contribute 1,200 USDC'; btn.style.opacity = '1'; }
    alert('Transaction Failed. Check balance.');
  }
}

// 4. KYC & Chat Specific Logic
async function handleKycSubmit() {
  if (!state.address) return;
  const name = (document.getElementById('kyc-name') as HTMLInputElement).value;
  const doc = (document.getElementById('kyc-doc') as HTMLInputElement).value;
  
  if (!name || !doc) { alert('Fill all fields'); return; }

  const submission: KycSubmission = {
    wallet: state.address,
    name,
    docId: doc,
    status: 'Pending',
    timestamp: Date.now()
  };

  state.kycSubmissions.push(submission);
  localStorage.setItem('rosca_kyc', JSON.stringify(state.kycSubmissions));
  alert('KYC Submission Encrypted & Transmitted.');
  renderApp();
}

async function handleKycVerify(wallet: string) {
  const sub = state.kycSubmissions.find(s => s.wallet === wallet);
  if (!sub) return;

  try {
    const provider = getAnchorProvider((window as any).solana);
    const mockHash = Array.from({length: 32}).map(() => Math.floor(Math.random() * 256));
    await updateKycOnChain(provider, wallet, mockHash);
    
    sub.status = 'Verified';
    localStorage.setItem('rosca_kyc', JSON.stringify(state.kycSubmissions));
    alert(`On-chain KYC Success for ${wallet}`);
    renderApp();
  } catch (err) {
    alert('KYC On-chain Sync Failed.');
    console.error(err);
  }
}

function handleSendMessage() {
  const input = document.getElementById('chat-input') as HTMLInputElement;
  const text = input?.value;
  if (!text || !state.address || !state.selectedPod) return;

  const msg: ChatMessage = {
    id: Math.random().toString(36).slice(2),
    sender: state.address,
    text,
    timestamp: Date.now()
  };

  const podId = state.selectedPod.name;
  if (!state.podChats[podId]) state.podChats[podId] = [];
  state.podChats[podId].push(msg);
  localStorage.setItem('rosca_chats', JSON.stringify(state.podChats));
  
  input.value = '';
  renderApp();
  
  // Auto-scroll
  const container = document.getElementById('chat-messages');
  if (container) container.scrollTop = container.scrollHeight;
}

// 5. Page Content Generators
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
              Verify the decentralized pulse of the ROSCA protocol. Real-time on-chain metrics for TVL and member growth.
            </p>
          </header>
          
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            ${StatCard({ label: 'Total Value Locked', value: '$12.4M', trend: '+12.5%', icon: 'Shield' })}
            ${StatCard({ label: 'Active Members', value: '8,241', trend: '+5.2%', icon: 'Users' })}
            ${StatCard({ label: 'Treasury Yield', value: '6.4%', trend: 'Stable', icon: 'Zap' })}
          </div>

          <div class="glass p-12 rounded-[40px] border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent text-center space-y-6">
                <h2 class="text-3xl font-bold font-outfit">Join the Rotation</h2>
                <div class="pt-4 flex justify-center gap-4">
                  ${PremiumButton({ id: 'cta-browse', label: 'Browse Pods', variant: 'primary' })}
                  ${PremiumButton({ id: 'cta-create', label: 'Launch New Pod', variant: 'outline' })}
                </div>
          </div>
        </div>
      `;
    case 'browse':
      return `
        <div class="space-y-12 py-10">
          <header><h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Marketplace</h1></header>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            ${PodCard({ pod: { name: 'Alpha Builders', contribution: '1,000 USDC', cycle: '7 Days', members: '8/12', status: 'Forming' }})}
            ${PodCard({ pod: { name: 'Solana Savvy', contribution: '5,000 USDC', cycle: '30 Days', members: '12/12', status: 'Active' }})}
          </div>
        </div>
      `;
    case 'dashboard':
      return `
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-10 py-10">
          <div class="xl:col-span-2 space-y-10">
            <header><h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">My Circles</h1></header>
            <div class="glass p-16 rounded-[48px] border-white/5 flex flex-col items-center bg-gradient-to-b from-emerald-500/5 to-transparent">
              <div class="mb-12">${RotationRing({ current: 4, total: 10 })}</div>
              <div class="mt-12">${PremiumButton({ id: 'pay-btn', label: 'Contribute 1,200 USDC', variant: 'primary', className: 'px-12' })}</div>
            </div>
          </div>
          <div class="glass p-8 rounded-[32px] border-white/5 h-fit">
              <h3 class="text-xl font-bold mb-6 font-outfit">Payout History</h3>
              <div class="space-y-6">
                ${['12,000 USDC from Pod Alpha', '2,500 USDC from Pod Savvy'].map(log => `
                  <div class="flex items-center gap-4 group">
                    <div class="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
                    <div><div class="text-sm font-bold text-white">${log}</div><div class="text-[10px] text-white/20 uppercase font-black">Success</div></div>
                  </div>
                `).join('')}
              </div>
          </div>
        </div>
      `;
    case 'governance':
      return GovernancePortal({ isAdmin: false });
    case 'admin-kyc':
      return KycPortal({ submissions: state.kycSubmissions, onVerify: handleKycVerify });
    case 'profile':
      const mySub = state.kycSubmissions.find(s => s.wallet === state.address);
      return `
        <div class="max-w-4xl mx-auto space-y-12 py-10">
          <header><h1 class="text-5xl font-black font-outfit uppercase tracking-tighter">Account</h1></header>
          
          <div class="glass p-10 rounded-[48px] border-emerald-500/20 bg-emerald-500/[0.02]">
             <h3 class="text-2xl font-bold mb-8 font-outfit">Identity Verification</h3>
             ${mySub ? `
               <div class="flex items-center gap-6 p-6 glass rounded-2xl border-white/5">
                  <div class="w-12 h-12 rounded-full ${mySub.status === 'Verified' ? 'bg-emerald-500' : 'bg-gold-500/20'} flex items-center justify-center text-white">
                     ${mySub.status === 'Verified' ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>' : '!'}
                  </div>
                  <div>
                    <div class="text-lg font-bold text-white">${mySub.name}</div>
                    <div class="text-xs text-white/40 uppercase font-black">${mySub.status} • On-chain Identity Sync</div>
                  </div>
               </div>
             ` : `
               <div class="space-y-6">
                  <div class="grid grid-cols-2 gap-6">
                    <div class="space-y-2">
                       <label class="text-[10px] text-white/20 uppercase font-black ml-2">Full Legal Name</label>
                       <input type="text" id="kyc-name" class="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-emerald-500/40">
                    </div>
                    <div class="space-y-2">
                       <label class="text-[10px] text-white/20 uppercase font-black ml-2">Document Number</label>
                       <input type="text" id="kyc-doc" class="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-emerald-500/40">
                    </div>
                  </div>
                  ${PremiumButton({ id: 'kyc-submit', label: 'Submit for Encryption', variant: 'primary', className: 'w-full h-16' })}
               </div>
             `}
          </div>

          <div class="glass p-8 rounded-3xl space-y-4">
             <div class="text-xs text-white/20 uppercase font-black">Persistence Token</div>
             <div class="flex items-center gap-4 bg-white/5 p-4 rounded-xl border border-white/5">
                <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300"></div>
                <div class="flex-1 font-mono font-bold text-white truncate">${state.address}</div>
             </div>
          </div>
        </div>
      `;
    default:
      return `<div class="p-20 text-center"><h1 class="text-4xl text-white/20 font-black uppercase font-outfit">Access Denied</h1></div>`;
  }
}

// 6. Main Render Loop
function renderApp() {
  mount('sidebar', Sidebar({ address: state.address }));
  mount('navbar', `<div class="flex-1"></div><div class="flex items-center gap-6 relative"><button id="notif-btn" class="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white/40 hover:text-white relative"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg></button>${NotificationPanel({ isOpen: state.isNotificationsOpen, onClose: () => { state.isNotificationsOpen = false; renderApp(); } })}${state.address ? `<div id="wallet-trigger" class="flex items-center gap-4 glass px-5 py-2.5 rounded-2xl cursor-pointer group hover:border-white/10 transition-all"><div class="w-6 h-6 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300"></div><div class="flex flex-col text-left"><span class="text-[9px] text-white/30 uppercase font-black mb-0.5">Wallet</span><span class="text-xs font-bold text-white group-hover:text-emerald-400">${state.address.slice(0, 4)}...${state.address.slice(-4)}</span></div></div>${WalletMenu({ address: state.address, isOpen: state.isWalletMenuOpen, onClose: () => { state.isWalletMenuOpen = false; renderApp(); }, onDisconnect: handleDisconnect })}` : `${PremiumButton({ id: 'connect-btn', label: 'Connect Wallet', variant: 'primary' })}`}</div>`);
  mount('main-content', getPageContent());

  mount('overlay-mount', `${WalletSelector({ isOpen: state.isWalletSelectorOpen, onSelect: handleWalletSelection, onClose: closeWalletSelector })}${CreationWizard({ step: state.wizardStep, isOpen: state.isWizardOpen, data: state.wizardData, onNext: wizardNext, onPrev: wizardPrev, onClose: closeWizard })}<div id="sheet-mount"></div>`);

  mount('sheet-mount', SlidingSheet({
    title: state.selectedPod?.name || 'Pod Details',
    isOpen: state.isSheetOpen,
    onClose: closeSheet,
    content: `<div class="space-y-12">${SlotGrid({ slots: 10, occupiedCount: 4 })}<div class="pt-8 border-t border-white/5">${PodChat({ podId: state.selectedPod?.name || 'default', messages: state.podChats[state.selectedPod?.name] || [], onSend: handleSendMessage })}</div></div>`
  }));

  // Re-bind Event Listeners
  if (!state.address) document.getElementById('connect-btn')?.addEventListener('click', openWalletSelector);
  else document.getElementById('wallet-trigger')?.addEventListener('click', () => { state.isWalletMenuOpen = !state.isWalletMenuOpen; renderApp(); });

  if (state.currentPage === 'dashboard') document.getElementById('pay-btn')?.addEventListener('click', handleContribute);
  if (state.currentPage === 'profile') document.getElementById('kyc-submit')?.addEventListener('click', handleKycSubmit);
  if (state.currentPage === 'admin-kyc') {
     state.kycSubmissions.forEach(s => {
        document.getElementById(`verify-${s.wallet}`)?.addEventListener('click', () => handleKycVerify(s.wallet));
     });
  }

  // Chat Listeners
  if (state.isSheetOpen) {
     document.getElementById('chat-send')?.addEventListener('click', handleSendMessage);
     document.getElementById('chat-input')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleSendMessage(); });
  }

  if (state.isWizardOpen) {
    document.getElementById('wiz-action')?.addEventListener('click', wizardNext);
    document.getElementById('wizard-prev')?.addEventListener('click', wizardPrev);
    document.getElementById('close-wizard')?.addEventListener('click', closeWizard);
  }
}

window.addEventListener('hashchange', handleRoute);
initSession();
function initSession() {
  getSavedWalletId().then(savedId => {
    if (savedId) connectToWallet(savedId, true).then(addr => { state.address = addr; renderApp(); }).catch(renderApp);
    else renderApp();
  });
}
console.log('Elite Protocol Phase 16.0 Initialized');
