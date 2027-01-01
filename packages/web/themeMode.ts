// Light, dark, or as the computer is set. The page is painted right from the first moment.
import { useSyncExternalStore } from 'react';

export type ThemeMode = 'auto' | 'light' | 'dark';
const KEY = 'theme';
const system = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

const read = (): ThemeMode => { const saved = localStorage.getItem(KEY); return saved === 'light' || saved === 'dark' ? saved : 'auto'; };
const paint = () => {
  const mode = read();
  const dark = mode === 'dark' || (mode === 'auto' && system.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#101714' : '#f6f7f4');
  listeners.forEach((tell) => tell());
};
paint();
system.addEventListener('change', paint);

export const setThemeMode = (mode: ThemeMode) => { localStorage.setItem(KEY, mode); paint(); };
export const useThemeMode = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => { listeners.delete(tell); }; }, read);
