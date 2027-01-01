// Who is signed in, and how they like to read the clock
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { FriendlyError, setOnExpired } from './api';
import { stopNotifications } from './notifications';
import type { Account, User } from './account';
import type { Clock } from './time';

const CLOCK_KEY = 'clock';

type Session = {
  ready: boolean; signedIn: boolean; user: User | null; clock: Clock;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>; reloadUser: () => Promise<void>; setClock: (clock: Clock) => void;
};
const Context = createContext<Session | null>(null);

/** `role` keeps, say, a customer out of the rider app. `oldKeys` were written by earlier versions. */
export function SessionProvider({ account, tokenKey, role, oldKeys = [], children }: {
  account: Account; tokenKey: string; role: string; oldKeys?: string[]; children: ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [clock, setClockState] = useState<Clock>('standard');

  const reloadUser = useCallback(async () => setUser(await account.getProfile()), [account]);

  const forget = useCallback(async () => {
    await Promise.all([tokenKey, ...oldKeys].map((key) => SecureStore.deleteItemAsync(key)));
    setSignedIn(false);
    setUser(null);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/SignIn');
  }, [router, tokenKey, oldKeys]);

  const signOut = useCallback(async () => {
    await stopNotifications(account); // needs the token that `forget` removes
    await forget();
  }, [account, forget]);

  useEffect(() => { setOnExpired(forget); }, [forget]);

  useEffect(() => {
    (async () => {
      const [token, savedClock] = await Promise.all([SecureStore.getItemAsync(tokenKey), SecureStore.getItemAsync(CLOCK_KEY)]);
      if (savedClock === 'ethiopian') setClockState('ethiopian');
      setSignedIn(Boolean(token));
      setReady(true);
      if (token) reloadUser().catch(() => {}); // offline: the screens say so themselves
    })();
  }, [reloadUser, tokenKey]);

  const value = useMemo<Session>(() => ({
    ready, signedIn, user, clock, signOut, reloadUser,
    signIn: async (email, password) => {
      const { token, user: person } = await account.signIn(email, password);
      if (person.role !== role) throw new FriendlyError(`This app is for ${role}s. Please use the account you got for it.`);
      await SecureStore.setItemAsync(tokenKey, token);
      setUser(person);
      setSignedIn(true);
      reloadUser().catch(() => {}); // the whole account, with what it remembers
    },
    setClock: (next) => {
      setClockState(next);
      SecureStore.setItemAsync(CLOCK_KEY, next);
    },
  }), [ready, signedIn, user, clock, signOut, reloadUser, account, tokenKey, role]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useSession = () => {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
};
