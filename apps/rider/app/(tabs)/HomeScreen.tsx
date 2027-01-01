import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorText } from '@shared/api';
import { birr, plural } from '@shared/format';
import { Banknote, Bike, ChevronRight } from '@shared/icons';
import { askForNotifications } from '@shared/notifications';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { timeText } from '@shared/time';
import { Avatar, Button, Card, Notice, T, Tile, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { RiderMap } from '../../components/RiderMap';
import { account, getAccepted, getAvailable, getEarnings, getPins, getRider, setDuty } from '../../lib/api';
import { useMyPosition } from '../../lib/useMyPosition';

function OffDuty({ earned, busy, onStart }: { earned: number; busy: boolean; onStart: () => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 28, paddingHorizontal: 20, paddingBottom: 20 }}>
      <T as="hero">You are off duty</T>
      <T style={{ color: color.muted, fontSize: 18, lineHeight: 26, marginTop: 12 }}>{earned > 0 ? `Rest well. You made ${birr(earned)} today.` : 'Go on duty when you are ready to ride.'}</T>
      <View style={[styles.band, styles.center, { flex: 1, marginVertical: 20, gap: 14 }]}>
        <Tile icon={Bike} size={84} bg={color.surface} />
        <T style={{ color: color.muted, textAlign: 'center' }}>No deliveries will be offered to you.</T>
      </View>
      <Button title="Go on duty" height={68} busy={busy} onPress={onStart} />
    </View>
  );
}

export default function HomeScreen() {
  const { color, lift, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { user, clock } = useSession();
  const me = useMyPosition();
  const [picked, setPicked] = useState<number>();
  const [busy, setBusy] = useState(false);
  const { data, error, reload } = useLoad(async () => {
    const id = user?.user_id ?? (await account.getProfile()).user_id;
    const [rider, available, accepted, earnings, pins] = await Promise.all([getRider(id), getAvailable(), getAccepted(), getEarnings(id), getPins()]);
    return { id, rider, available, accepted, earnings, pins };
  }, { every: 10000 });
  const onDuty = data ? data.rider.status !== 'offline' : false;
  useEffect(() => { if (onDuty) askForNotifications(account); }, [onDuty]);

  const pins = useMemo(() => (data?.pins ?? []).map((p) => ({ id: p.restaurant_id, title: p.title, latitude: p.latitude, longitude: p.longitude })), [data?.pins]);

  const duty = async (on: boolean) => {
    if (!data) return;
    if (!on && data.accepted.length) return Alert.alert('Finish your delivery first', 'You can go off duty when the food is delivered.');
    setBusy(true);
    try {
      await setDuty(data.id, on);
      await reload();
    } catch (e) {
      Alert.alert('Not changed', errorText(e, 'Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.bg }}>
        {error ? <Notice title="Could not load your day" message={error} action="Try again" onAction={reload} /> : <ActivityIndicator size="large" color={color.primary} />}
      </View>
    );
  }
  const { rider, available, accepted, earnings } = data;
  if (rider.status === 'offline') return <OffDuty earned={Number(earnings.today_earnings)} busy={busy} onStart={() => duty(true)} />;

  const facts = [[birr(earnings.today_earnings), 'today'], [String(earnings.today_deliveries), 'delivered'], [birr(earnings.week_earnings), 'this week']];
  const current = accepted[0];
  return (
    <View style={{ flex: 1, backgroundColor: color.surface2 }}>
      <View style={{ flex: 1 }}>
        <RiderMap me={me} pins={pins} target={picked} onPick={(id) => setPicked(id === picked ? undefined : id)} />
        <Card style={[styles.row, { position: 'absolute', left: 16, right: 16, top: top + 10, gap: 12, padding: 12 }]}>
          <Avatar name={user?.name ?? 'Rider'} size={46} dark={false} />
          <View style={{ flex: 1 }}><T as="name">You are on duty</T><T as="small">{me ? 'Tap a restaurant to see the way' : 'Turn on location to see the way'}</T></View>
          <Pressable onPress={() => duty(false)} disabled={busy} accessibilityRole="switch" accessibilityLabel="On duty" accessibilityState={{ checked: true, busy }} style={{ width: 72, height: 44, borderRadius: 22, backgroundColor: tone.good.fg, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 5, opacity: busy ? 0.6 : 1 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: color.surface }} />
          </Pressable>
        </Card>
      </View>
      <View style={[{ backgroundColor: color.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: color.border, marginTop: -24, padding: 20 }, lift]}>
        <T as="title" accessibilityLiveRegion="polite" style={{ fontSize: 26, lineHeight: 30 }}>{current ? 'You have a delivery' : available.length ? `${plural(available.length, 'delivery', 'deliveries')} waiting` : 'Nothing waiting right now'}</T>
        {accepted.map((d) => (
          <Pressable key={d.order_id} onPress={() => router.push({ pathname: '/DeliveryScreen', params: { orderId: d.order_id } })} accessibilityRole="button" style={[styles.card, styles.row, { gap: 12, padding: 14, marginTop: 14 }]}>
            <View style={{ flex: 1 }}><T as="name" numberOfLines={1}>{d.restaurant_name} to {d.customer_name}</T><T as="small">{[d.order_status === 'on_the_way' ? 'With you' : d.order_status === 'ready' ? 'Ready to pick up' : 'Still cooking', d.promised_at && `due ${timeText(d.promised_at, clock)}`].filter(Boolean).join(', ')}</T></View>
            <T as="strong">Open</T><ChevronRight size={20} color={color.text} />
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}>
          {facts.map(([n, label]) => <View key={label} accessible style={[styles.card, { flex: 1, padding: 12 }]}><T as="name" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 19 }}>{n}</T><T as="small" style={{ fontSize: 13 }}>{label}</T></View>)}
        </View>
        {Number(earnings.cash_held) > 0 && (
          <Pressable onPress={() => router.navigate('/EarningScreen')} accessibilityRole="button" style={[styles.row, { gap: 12, padding: 14, marginBottom: 14, borderRadius: 16, borderWidth: 1, borderColor: tone.soon.fg, backgroundColor: tone.soon.bg }]}>
            <Banknote size={24} color={tone.soon.fg} />
            <View style={{ flex: 1 }}><T as="name">{birr(earnings.cash_held)} cash to hand in</T><T as="small" style={{ color: tone.soon.fg }}>Collected for the office. Not your pay.</T></View>
            <ChevronRight size={20} color={tone.soon.fg} />
          </Pressable>
        )}
        <Button title="See deliveries" height={64} disabled={!available.length} kind={current ? 'plain' : 'main'} onPress={() => router.push('/AvailableDeliveriesScreen')} />
      </View>
    </View>
  );
}
