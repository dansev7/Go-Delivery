import { useEffect } from 'react';
import { Stack, type Href } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { fontFiles, useTheme } from '@shared/theme';
import { AccountTheme, ThemeProvider } from '@shared/themeMode';
import { account, TOKEN_KEY } from '../lib/api';
import { CartProvider } from '../lib/cart';
import { PlacesProvider } from '../lib/places';
import { Notifications } from '@shared/notifications';
import { SessionProvider } from '@shared/session';

SplashScreen.preventAutoHideAsync();

const OLD_KEYS = ['userEmail', 'firstName', 'lastName', 'userId', 'phoneNumber', 'restaurantId'];
const openOrder = (orderId: number): Href => ({ pathname: '/OrderDetailScreen', params: { orderId } });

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
      <SessionProvider account={account} tokenKey={TOKEN_KEY} role="customer" oldKeys={OLD_KEYS}>
        <AccountTheme />
        <PlacesProvider>
          <CartProvider>
            <Notifications account={account} open={openOrder} />
            <Pages />
          </CartProvider>
        </PlacesProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
