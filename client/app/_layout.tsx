import { useEffect } from 'react';
import { Stack, type Href } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { color, fontFiles } from '@shared/theme';
import { account, TOKEN_KEY } from '../lib/api';
import { CartProvider } from '../lib/cart';
import { PlacesProvider } from '../lib/places';
import { Notifications } from '@shared/notifications';
import { SessionProvider } from '@shared/session';

SplashScreen.preventAutoHideAsync();

const OLD_KEYS = ['userEmail', 'firstName', 'lastName', 'userId', 'phoneNumber', 'restaurantId'];
const openOrder = (orderId: number): Href => ({ pathname: '/OrderDetailScreen', params: { orderId } });

export default function Layout() {
  const [loaded, error] = useFonts(fontFiles);
  const done = loaded || Boolean(error); // without the fonts the app is still usable

  useEffect(() => { if (done) SplashScreen.hideAsync(); }, [done]);
  if (!done) return null;

  return (
    <SessionProvider account={account} tokenKey={TOKEN_KEY} role="customer" oldKeys={OLD_KEYS}>
      <PlacesProvider>
      <CartProvider>
        <Notifications account={account} open={openOrder} />
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ground } }} />
      </CartProvider>
      </PlacesProvider>
    </SessionProvider>
  );
}
