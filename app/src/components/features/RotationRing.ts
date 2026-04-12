export function RotationRing({ current, total }: { current: number, total: number }) {
  const radius = 100;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (current / total) * circ;

  return `
    <div class="relative w-64 h-64 mx-auto">
      <svg class="w-full h-full -rotate-90">
        <circle cx="128" cy="128" r="${radius}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="12" />
        <circle 
          cx="128" cy="128" r="${radius}" 
          fill="none" stroke="#10b981" stroke-width="12" 
          stroke-dasharray="${circ}"
          stroke-dashoffset="${offset}"
          class="transition-all duration-1000 ease-out"
        />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <span class="text-white/40 text-[10px] uppercase font-bold tracking-widest">Round</span>
        <span class="text-5xl font-bold font-outfit text-white">${current}/${total}</span>
      </div>
    </div>
  `;
}
