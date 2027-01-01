// Notifications while the app is closed. They work only in an installed build that is
// linked to an Expo project; in Expo Go and on the web everything here does nothing.
import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { usePathname, useRouter, type Href } from 'expo-router';
import type { Account } from './account';
import { palettes } from './theme';
import { useSession } from './session';

type Module = typeof import('expo-notifications');
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;

// Loading the module is already an error in Expo Go on Android
const load = (): Module | null => {
  if (Platform.OS === 'web' || !projectId || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  try {
    return require('expo-notifications') as Module;
  } catch {
    return null; // installed before notifications were added
  }
};
const push = load();

push?.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let thisPhone: string | undefined;

const register = async (account: Account, mayAsk: boolean) => {
  if (!push) return;
  try {
    // Android asks for permission only once a channel exists
    if (Platform.OS === 'android') {
      await push.setNotificationChannelAsync('orders', { name: 'Orders', importance: push.AndroidImportance.HIGH, lightColor: palettes.light.accent });
    }
    let { granted } = await push.getPermissionsAsync();
    if (!granted && mayAsk) ({ granted } = await push.requestPermissionsAsync());
    if (!granted) return;
    const { data } = await push.getExpoPushTokenAsync({ projectId });
    await account.addPhone(data);
    thisPhone = data;
  } catch (error) {
    console.warn('Notifications are not set up:', error); // the app works without them
  }
};

/** Ask at a moment when the person sees why. Asking again after an answer does nothing. */
export const askForNotifications = (account: Account) => register(account, true);

export const stopNotifications = async (account: Account) => {
  if (thisPhone) await account.removePhone(thisPhone).catch(() => {}); // offline: sign out anyway
  thisPhone = undefined;
};

function Listener({ push: module, account, open }: { push: Module; account: Account; open: (orderId: number) => Href }) {
  const router = useRouter();
  const { signedIn } = useSession();
  const started = usePathname() !== '/'; // the first screen has decided where to go
  const tapped = module.useLastNotificationResponse();

  useEffect(() => { if (signedIn) void register(account, false); }, [signedIn, account]);
  useEffect(() => {
    const orderId = Number(tapped?.notification.request.content.data?.orderId);
    if (!orderId || !signedIn || !started) return;
    module.clearLastNotificationResponse();
    router.push(open(orderId));
  }, [tapped, signedIn, started, module, open, router]);
  return null;
}

/** Keeps this phone registered, and opens the right screen when a notification is tapped */
export const Notifications = (props: { account: Account; open: (orderId: number) => Href }) => (push ? <Listener push={push} {...props} /> : null);
