// Who is signed in, and how they like to read the clock
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { setOnExpired } from '@shared/api';
import type { Clock } from '@shared/time';
import { getProfile, signIn as requestSignIn, TOKEN_KEY, type User } from './api';

const CLOCK_KEY = 'clock';
// Written by earlier versions of the app
const OLD_KEYS = ['userEmail', 'firstName', 'lastName', 'userId', 'phoneNumber', 'restaurantId'];

type Session = {
  ready: boolean; signedIn: boolean; user: User | null; clock: Clock;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>; reloadUser: () => Promise<void>; setClock: (clock: Clock) => void;
};
const Context = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [clock, setClockState] = useState<Clock>('standard');

  const reloadUser = useCallback(async () => setUser(await getProfile()), []);

  const signOut = useCallback(async () => {
    await Promise.all([TOKEN_KEY, ...OLD_KEYS].map((key) => SecureStore.deleteItemAsync(key)));
    setSignedIn(false);
    setUser(null);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/SignIn');
  }, [router]);

  useEffect(() => { setOnExpired(signOut); }, [signOut]);

  useEffect(() => {
    (async () => {
      const [token, savedClock] = await Promise.all([SecureStore.getItemAsync(TOKEN_KEY), SecureStore.getItemAsync(CLOCK_KEY)]);
      if (savedClock === 'ethiopian') setClockState('ethiopian');
      setSignedIn(Boolean(token));
      setReady(true);
      if (token) reloadUser().catch(() => {}); // offline: the screens say so themselves
    })();
  }, [reloadUser]);

  const value = useMemo<Session>(() => ({
    ready, signedIn, user, clock, signOut, reloadUser,
    signIn: async (email, password) => {
      const { token, user: person } = await requestSignIn(email, password);
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      setUser(person);
      setSignedIn(true);
    },
    setClock: (next) => {
      setClockState(next);
      SecureStore.setItemAsync(CLOCK_KEY, next);
    },
  }), [ready, signedIn, user, clock, signOut, reloadUser]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useSession = () => {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
};
