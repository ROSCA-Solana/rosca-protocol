export function RotationRing({ current, total }: { current: number, total: number }) {
  const radius = 100;
  const circ = 2 * Math.PI * radius;
  const gap = 4; // Degrees of gap between segments
  const segmentLength = (circ / total) - (gap * (circ / 360));
  
  // Calculate segments
  const segments = Array.from({ length: total }).map((_, i) => {
    const angle = (i * (360 / total)) - 90;
    const isWinner = i === (current % total);
    
    return `
      <circle 
        cx="128" cy="128" r="${radius}" 
        fill="none" 
        stroke="${isWinner ? '#10b981' : i < current ? '#059669' : 'rgba(255,255,255,0.05)'}" 
        stroke-width="${isWinner ? '16' : '10'}" 
        stroke-dasharray="${segmentLength} ${circ - segmentLength}"
        transform="rotate(${angle} 128 128)"
        class="transition-all duration-700 ${isWinner ? 'animate-pulse' : ''}"
      />
    `;
  }).join('');

  return `
    <div class="relative w-72 h-72 mx-auto flex items-center justify-center">
      <svg class="w-full h-full absolute inset-0 pointer-events-none">
        ${segments}
      </svg>
      <div class="z-10 flex flex-col items-center justify-center bg-black/40 backdrop-blur-3xl w-48 h-48 rounded-full border border-white/5 shadow-2xl">
        <span class="text-white/40 text-[10px] uppercase font-black tracking-[0.3em]">Lifecycle</span>
        <span class="text-6xl font-black font-outfit text-white tracking-tighter">${current}/${total}</span>
        <span class="text-[9px] text-emerald-500 font-bold uppercase mt-2 tracking-widest">${current === 0 ? 'Buffer Round' : 'Pay-out Stage'}</span>
      </div>
    </div>
  `;
}
