import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { color, fontFiles } from '@shared/theme';
import { CartProvider } from '../lib/cart';
import { SessionProvider } from '../lib/session';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [loaded, error] = useFonts(fontFiles);
  const done = loaded || Boolean(error); // without the fonts the app is still usable

  useEffect(() => { if (done) SplashScreen.hideAsync(); }, [done]);
  if (!done) return null;

  return (
    <SessionProvider>
      <CartProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ground } }} />
      </CartProvider>
    </SessionProvider>
  );
}
