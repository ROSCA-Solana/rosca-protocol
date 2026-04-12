import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function mount(id: string, html: string) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}
