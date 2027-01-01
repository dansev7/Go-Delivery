// Light, dark, or as the device is set. themeInit.js has already painted the page right; this keeps it right
// while the page is open, remembers the choice in this browser, and for people who are signed in also in their account.
import { useSyncExternalStore } from 'react';

export type ThemeMode = 'auto' | 'light' | 'dark';
const KEY = 'theme';
const system = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();
const isMode = (value: unknown): value is ThemeMode => value === 'auto' || value === 'light' || value === 'dark';

// Private windows may refuse storage: the choice then lasts as long as the page
let unsaved: ThemeMode = 'auto';
const read = (): ThemeMode => {
  try { const saved = localStorage.getItem(KEY); return saved === 'light' || saved === 'dark' ? saved : unsaved; } catch { return unsaved; }
};
const keep = (mode: ThemeMode) => { unsaved = mode; try { localStorage.setItem(KEY, mode); } catch { /* see above */ } };
const paint = () => {
  const mode = read();
  const dark = mode === 'dark' || (mode === 'auto' && system.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelectorAll('meta[name=theme-color]').forEach((meta) => meta.setAttribute('content', dark ? '#101714' : '#f6f7f4'));
  listeners.forEach((tell) => tell());
};
paint();
system.addEventListener('change', paint);
// Another tab of the same website changed it
window.addEventListener('storage', (event) => { if (event.key === KEY) paint(); });

let tellAccount: ((mode: ThemeMode) => void) | null = null;
export const setThemeMode = (mode: ThemeMode) => { keep(mode); paint(); tellAccount?.(mode); };
export const useThemeMode = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => { listeners.delete(tell); }; }, read);

/**
 * Somebody signed in. What their account remembers wins over this browser, so the choice follows them to another
 * computer. An account that remembers nothing yet learns what was chosen here. Returns what to call at sign-out.
 */
export const followAccount = (saved: unknown, save: (mode: ThemeMode) => void) => {
  if (isMode(saved)) { if (saved !== read()) { keep(saved); paint(); } } else if (read() !== 'auto') save(read());
  tellAccount = save;
  return () => { if (tellAccount === save) tellAccount = null; };
};
