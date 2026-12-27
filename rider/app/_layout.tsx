import { useEffect } from 'react';
import { Stack, type Href } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Notifications } from '@shared/notifications';
import { SessionProvider } from '@shared/session';
import { color, fontFiles } from '@shared/theme';
import { account, TOKEN_KEY } from '../lib/api';

SplashScreen.preventAutoHideAsync();

const OLD_KEYS = ['riderId'];
const openDeliveries = (): Href => '/AvailableDeliveriesScreen';

export default function Layout() {
  const [loaded, error] = useFonts(fontFiles);
  const done = loaded || Boolean(error); // without the fonts the app is still usable

  useEffect(() => { if (done) SplashScreen.hideAsync(); }, [done]);
  if (!done) return null;

  return (
    <SessionProvider account={account} tokenKey={TOKEN_KEY} role="rider" oldKeys={OLD_KEYS}>
      <Notifications account={account} open={openDeliveries} />
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ground } }} />
    </SessionProvider>
  );
}
