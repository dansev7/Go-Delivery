// The theme: the exact colours of the specification, the right one before anything is painted, and a choice that lasts.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// From apps/web, where the tests run
const file = (path: string) => readFileSync(`../../${path}`, 'utf8');
const css = file('packages/web/theme.css');
const block = (start: string) => { const from = css.indexOf(start); return css.slice(css.indexOf('{', from) + 1, css.indexOf('}', from)); };
const tokens = (text: string) => Object.fromEntries([...text.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]));

const SPEC = {
  light: { bg: '#f6f7f4', surface: '#fff', 'surface-2': '#eef1ec', text: '#17211d', muted: '#59665f', border: '#d9e0d9', primary: '#b83a25', accent: '#d6a545' },
  dark: { bg: '#101714', surface: '#17211c', 'surface-2': '#202c25', text: '#edf3ee', muted: '#b2c0b6', border: '#35443b', primary: '#f0785e', accent: '#e4b95d' },
};

describe('the colours', () => {
  it('are the 16 of the Market Signal specification', () => {
    expect(tokens(block(':root {'))).toMatchObject(SPEC.light);
    expect(tokens(block(':root[data-theme=dark]'))).toMatchObject(SPEC.dark);
  });
  it('are the same for a dark device without the script as for a chosen dark theme', () => {
    expect(tokens(block(':root:not([data-theme])'))).toEqual(tokens(block(':root[data-theme=dark]')));
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme\]\)/);
  });
  it('are the same in the phone apps, every one the websites and the apps share', () => {
    const app = file('packages/mobile/theme.ts');
    const palette = (name: string) => {
      const from = app.indexOf(`const ${name}`);
      const body = app.slice(app.indexOf('{', from) + 1, app.indexOf('};', from));
      return Object.fromEntries([...body.matchAll(/^\s*(\w+): '(#[0-9A-Fa-f]{6})'/gm)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
    };
    const long = (hex: string) => (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex);
    const web = { light: tokens(block(':root {')), dark: tokens(block(':root[data-theme=dark]')) };
    const names = { bg: 'bg', surface: 'surface', surface2: 'surface-2', text: 'text', muted: 'muted', border: 'border', primary: 'primary', accent: 'accent', borderStrong: 'border-strong', onPrimary: 'on-primary', onAccent: 'on-accent', strong: 'strong', onStrong: 'on-strong', focus: 'focus', chart: 'chart' };
    for (const scheme of ['light', 'dark'] as const) {
      const mine = palette(scheme);
      for (const [inApp, onWeb] of Object.entries(names)) expect([scheme, inApp, mine[inApp]]).toEqual([scheme, inApp, long(web[scheme][onWeb]!)]);
    }
    // The tags: fine, soon, wrong, news
    const tones = (scheme: string) => { const from = app.indexOf(`  ${scheme}: {`, app.indexOf('const tones')); return app.slice(from, app.indexOf('  },', from)); };
    for (const scheme of ['light', 'dark'] as const) {
      for (const [tone, onWeb] of [['good', 'success'], ['soon', 'warning'], ['bad', 'danger'], ['info', 'info']] as const) {
        const [, fg, bg] = tones(scheme).match(new RegExp(`${tone}: \\{ fg: '(#\\w+)', bg: '(#\\w+)'`))!;
        expect([scheme, tone, fg!.toLowerCase(), bg!.toLowerCase()]).toEqual([scheme, tone, long(web[scheme][onWeb]!), long(web[scheme][`${onWeb}-bg`]!)]);
      }
    }
  });
  it('are written in the theme file only', () => {
    for (const path of ['apps/web/src/web.css', 'apps/restaurant/src/kitchen.css']) expect(file(path).match(/#[0-9a-f]{3,8}\b|rgba?\(/gi)).toBeNull();
    expect(css.slice(css.indexOf('*, *::before')).match(/#[0-9a-f]{3,8}\b|rgba\(/gi)).toBeNull();
  });
});

describe('before the page is painted', () => {
  const init = file('packages/web/themeInit.js');
  const open = (saved: string | null, deviceDark: boolean, storage = true) => {
    document.documentElement.removeAttribute('data-theme');
    document.head.innerHTML = '<meta name="theme-color" content="#f6f7f4" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#101714" media="(prefers-color-scheme: dark)">';
    const window_ = { matchMedia: () => ({ matches: deviceDark }) };
    const localStorage_ = { getItem: () => { if (!storage) throw new Error('storage is off'); return saved; } };
    new Function('window', 'localStorage', 'document', init)(window_, localStorage_, document);
    return [document.documentElement.dataset.theme, ...[...document.querySelectorAll('meta[name=theme-color]')].map((m) => m.getAttribute('content'))];
  };
  it('a saved choice wins over the device, both ways', () => {
    expect(open('dark', false)).toEqual(['dark', '#101714', '#101714']);
    expect(open('light', true)).toEqual(['light', '#f6f7f4', '#f6f7f4']);
  });
  it('without a choice the device decides', () => {
    expect(open(null, true)[0]).toBe('dark');
    expect(open(null, false)[0]).toBe('light');
    expect(open('auto', true)[0]).toBe('dark');
    expect(open('nonsense', false)[0]).toBe('light');
  });
  it('works when the browser refuses storage', () => {
    expect(open(null, true, false)[0]).toBe('dark');
  });
  it('is in the head of all three websites, before the page is drawn', () => {
    for (const app of ['web', 'admin', 'restaurant']) {
      const html = file(`apps/${app}/index.html`);
      expect(html.indexOf('<!-- theme-first -->')).toBeGreaterThan(0);
      expect(html.indexOf('<!-- theme-first -->')).toBeLessThan(html.indexOf('</head>'));
      expect(html.match(/name="theme-color"/g)).toHaveLength(2);
      expect(file(`apps/${app}/vite.config.ts`)).toContain('themeFirst()');
    }
  });
});

describe('while the page is open', () => {
  let device: { matches: boolean; change?: () => void };
  const start = async (saved?: string) => {
    vi.resetModules();
    localStorage.clear();
    if (saved) localStorage.setItem('theme', saved);
    window.matchMedia = (() => ({ get matches() { return device.matches; }, addEventListener: (_: string, tell: () => void) => { device.change = tell; }, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    return import('@shared/themeMode');
  };
  const shown = () => document.documentElement.dataset.theme;
  beforeEach(() => { device = { matches: false }; });

  it('remembers a choice and shows it at once', async () => {
    const theme = await start();
    expect(shown()).toBe('light');
    theme.setThemeMode('dark');
    expect([shown(), localStorage.getItem('theme')]).toEqual(['dark', 'dark']);
    expect((await start('dark')) && shown()).toBe('dark'); // opened again
  });
  it('follows the device while "System" is chosen, and not after a choice', async () => {
    const theme = await start();
    device.matches = true; device.change!();
    expect(shown()).toBe('dark');
    theme.setThemeMode('light');
    device.change!();
    expect(shown()).toBe('light');
    theme.setThemeMode('auto');
    expect(shown()).toBe('dark');
  });
  it('takes what the account remembers, and tells the account what is chosen later', async () => {
    const theme = await start('light');
    const save = vi.fn();
    const leave = theme.followAccount('dark', save);
    expect([shown(), localStorage.getItem('theme')]).toEqual(['dark', 'dark']);
    expect(save).not.toHaveBeenCalled(); // the account knew already
    theme.setThemeMode('auto');
    expect(save).toHaveBeenLastCalledWith('auto');
    leave(); // signed out
    theme.setThemeMode('light');
    expect(save).toHaveBeenCalledTimes(1);
  });
  it('gives an account that remembers nothing the choice of this browser', async () => {
    const theme = await start('dark');
    const save = vi.fn();
    theme.followAccount(undefined, save);
    expect(save).toHaveBeenCalledWith('dark');
    expect(shown()).toBe('dark');
    const other = await start(); // nothing chosen here either: nothing to tell
    const quiet = vi.fn();
    other.followAccount('nonsense', quiet);
    expect(quiet).not.toHaveBeenCalled();
  });
});
