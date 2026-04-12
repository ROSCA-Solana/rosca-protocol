import { cn } from '../../lib/utils';
import { PremiumButton } from '../ui/PremiumButton';

export function SlidingSheet({ title, isOpen, onClose, content }: { title: string, isOpen: boolean, onClose: () => void, content: string }) {
  if (!isOpen) return '';

  return `
    <div id="sheet-overlay" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] animate-in fade-in duration-300">
      <div id="sheet-content" class="absolute right-0 top-0 h-full w-full max-w-2xl bg-[#020617] border-l border-white/10 shadow-2xl p-10 flex flex-col animate-in slide-in-from-right duration-500">
        <header class="flex justify-between items-center mb-12">
          <h2 class="text-3xl font-black font-outfit uppercase tracking-tighter text-white">${title}</h2>
          <button id="close-sheet" class="w-10 h-10 glass rounded-full flex items-center justify-center text-white/40 hover:text-white transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </header>

        <div class="flex-1 overflow-y-auto custom-scrollbar pr-4">
          ${content}
        </div>

        <footer class="pt-8 border-t border-white/5 bg-gradient-to-t from-[#020617] to-transparent">
          ${PremiumButton({ id: 'sheet-action', label: 'Participate in Pod', variant: 'primary', className: 'w-full py-4' })}
        </footer>
      </div>
    </div>
  `;
}
