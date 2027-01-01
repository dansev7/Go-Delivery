import { useEffect } from 'react';
import { Stack, type Href } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { Notifications } from '@shared/notifications';
import { SessionProvider } from '@shared/session';
import { fontFiles, useTheme } from '@shared/theme';
import { AccountTheme, ThemeProvider } from '@shared/themeMode';
import { account, TOKEN_KEY } from '../lib/api';

SplashScreen.preventAutoHideAsync();

const OLD_KEYS = ['riderId'];
const openDeliveries = (): Href => '/AvailableDeliveriesScreen';

function Pages() {
  const { color } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />;
}

export default function Layout() {
  const [loaded, error] = useFonts(fontFiles);
  const done = loaded || Boolean(error); // without the fonts the app is still usable

  useEffect(() => { if (done) SplashScreen.hideAsync(); }, [done]);
  if (!done) return null;

  return (
    <ThemeProvider>
      <SessionProvider account={account} tokenKey={TOKEN_KEY} role="rider" oldKeys={OLD_KEYS}>
        <AccountTheme />
        <Notifications account={account} open={openDeliveries} />
        <Pages />
      </SessionProvider>
    </ThemeProvider>
  );
}
