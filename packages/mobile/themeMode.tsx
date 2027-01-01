// Light, dark, or whatever the phone is set to. Kept on the phone, and in the account once somebody signs in.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import type { Account } from './account';
import { useSession } from './session';
import { ThemeContext, themes, useTheme, type ThemeMode } from './theme';
import { Choice } from './ui';

const KEY = 'theme';
const MODES = ['auto', 'light', 'dark'] as const;
const isMode = (value: unknown): value is ThemeMode => MODES.includes(value as ThemeMode);

/** Read before the first screen is drawn, so the app never opens in the wrong theme */
const saved = (): ThemeMode => {
  try {
    const value = SecureStore.getItem(KEY);
    return isMode(value) ? value : 'auto';
  } catch {
    return 'auto';
  }
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(saved);
  const phone = useColorScheme();
  const scheme = mode === 'auto' ? (phone === 'dark' ? 'dark' : 'light') : mode;
  const theme = themes[scheme];

  // Keyboards, alerts and the space behind a screen that slides in belong to the phone: tell it too
  useEffect(() => { Appearance.setColorScheme(mode === 'auto' ? 'unspecified' : mode); }, [mode]);
  useEffect(() => { SystemUI.setBackgroundColorAsync(theme.color.bg).catch(() => {}); }, [theme]);

  const value = useMemo(() => ({
    ...theme,
    mode,
    setMode: (next: ThemeMode) => {
      setModeState(next);
      SecureStore.setItemAsync(KEY, next).catch(() => {});
    },
  }), [theme, mode]);

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeContext.Provider>
  );
}

let settledFor: number | null = null; // whose account has already had its say

/** Once somebody signs in, the theme their account remembers for the phone apps wins. Draws nothing. */
export function AccountTheme() {
  const { user } = useSession();
  const { setMode } = useTheme();
  const id = user?.user_id;
  const remembered = user?.metadata?.theme?.app;
  useEffect(() => {
    if (!id) { settledFor = null; return; }
    if (settledFor === id || !isMode(remembered)) return;
    settledFor = id;
    setMode(remembered);
    // setMode is new on every theme change, and must not bring the account's choice back
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, remembered]);
  return null;
}

/** The three choices. A choice made here is also kept in the account, so another phone opens the same way. */
export function ThemeChoice({ account }: { account: Account }) {
  const { user } = useSession();
  const { mode, setMode } = useTheme();
  const choose = (next: ThemeMode) => {
    setMode(next);
    if (!user) return;
    settledFor = user.user_id;
    account.saveTheme(next).catch(() => {}); // offline: the phone still remembers
  };
  return <Choice label="Theme" value={mode} onChange={choose} options={[{ value: 'auto', title: 'System' }, { value: 'light', title: 'Light' }, { value: 'dark', title: 'Dark' }]} />;
}
