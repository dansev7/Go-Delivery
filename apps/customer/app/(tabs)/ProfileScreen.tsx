import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChartColumn, CircleAlert, CircleQuestionMark, Clock3, FileText, Info, LockKeyhole, MapPin, MessageCircle, Pencil, ShieldCheck } from '@shared/icons';
import { Skyline } from '@shared/art';
import { color } from '@shared/theme';
import { plural } from '@shared/format';
import { Button, Card, Choice, LinkRow, Screen, Sun, T, Tile, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { getOrders } from '../../lib/api';
import { usePlaces } from '../../lib/places';
import { useSession } from '@shared/session';

export default function ProfileScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { user, clock, setClock, signOut, reloadUser } = useSession();
  const { data: orders } = useLoad(async () => {
    if (!user) await reloadUser();
    return (await getOrders()).filter((o) => o.order_status === 'delivered');
  });
  const { address } = usePlaces();
  const facts = [[orders?.length, 'orders'], [orders && new Set(orders.map((o) => o.restaurant_id)).size, 'places']] as const;
  const leave = () => Alert.alert('Sign out?', 'You need your email and password to come back.', [
    { text: 'Stay', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: signOut },
  ]);
  const list = { paddingVertical: 0, paddingHorizontal: 14 };

  return (
    <Screen bleed>
      <View style={{ height: 250 + top, backgroundColor: color.ink, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Sun size={170} style={{ position: 'absolute', right: -30, top: top + 30 }} />
        <Skyline height={104} />
        <View style={{ position: 'absolute', left: 20, top: top + 28, width: 235 }}>
          <T as="hero" numberOfLines={2} adjustsFontSizeToFit style={{ color: color.card }}>{user?.name ?? ' '}</T>
          <T style={{ color: color.onInk, marginTop: 6 }}>{user?.phone_number || user?.email}</T>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: -44, gap: 14 }}>
        <Card style={{ flexDirection: 'row' }}>
          {facts.map(([n, label], i) => (
            <View key={label} accessible accessibilityLabel={n === undefined ? undefined : plural(n, label.slice(0, -1))} style={[{ flex: 1, alignItems: 'center' }, i > 0 && { borderLeftWidth: 1, borderLeftColor: color.line }]}>
              <T as="section" style={{ fontSize: 26, lineHeight: 30 }}>{n ?? ' '}</T><T as="small">{label}</T>
            </View>
          ))}
        </Card>
        <Card style={list}>
          <LinkRow icon={MapPin} title="Addresses" value={address?.label ?? 'Add'} onPress={() => router.push('/AddressesScreen')} />
          <LinkRow icon={ChartColumn} title="Your habits" onPress={() => router.push('/HabitsScreen')} />
          <View style={[styles.linkRow, { minHeight: 68 }]}>
            <Tile icon={Clock3} size={40} /><T as="strong" style={{ flex: 1, fontSize: 17 }}>Clock</T>
            <Choice label="Clock" value={clock} onChange={setClock} options={[{ value: 'standard', title: '1:20 PM' }, { value: 'ethiopian', title: '7:20' }]} />
          </View>
        </Card>
        <Card style={list}>
          <LinkRow icon={Pencil} title="Edit profile" onPress={() => router.push('/EditProfile')} />
          <LinkRow icon={LockKeyhole} title="Change password" onPress={() => router.push('/ChangePassword')} last />
        </Card>
        <Card style={list}>
          <LinkRow icon={CircleAlert} title="Help with an order" onPress={() => router.push('/HelpScreen')} />
          <LinkRow icon={CircleQuestionMark} title="Questions" onPress={() => router.push('/FAQ')} />
          <LinkRow icon={MessageCircle} title="Contact us" onPress={() => router.push('/ContactSupport')} />
          <LinkRow icon={Info} title="About" onPress={() => router.push('/AboutUs')} />
          <LinkRow icon={ShieldCheck} title="Privacy" onPress={() => router.push('/PrivacyPolicy')} />
          <LinkRow icon={FileText} title="Terms" onPress={() => router.push('/TermsAndConditions')} last />
        </Card>
        <Button title="Sign out" kind="danger" height={54} onPress={leave} />
      </View>
    </Screen>
  );
}
