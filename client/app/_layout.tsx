import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { color, fontFiles } from '@shared/theme';
import { account, TOKEN_KEY } from '../lib/api';
import { CartProvider } from '../lib/cart';
import { SessionProvider } from '@shared/session';

SplashScreen.preventAutoHideAsync();

const OLD_KEYS = ['userEmail', 'firstName', 'lastName', 'userId', 'phoneNumber', 'restaurantId'];

export default function Layout() {
  const [loaded, error] = useFonts(fontFiles);
  const done = loaded || Boolean(error); // without the fonts the app is still usable

  useEffect(() => { if (done) SplashScreen.hideAsync(); }, [done]);
  if (!done) return null;

  return (
    <SessionProvider account={account} tokenKey={TOKEN_KEY} role="customer" oldKeys={OLD_KEYS}>
      <CartProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ground } }} />
      </CartProvider>
    </SessionProvider>
  );
}
