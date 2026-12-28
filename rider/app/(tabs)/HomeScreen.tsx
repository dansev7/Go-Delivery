import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { errorText } from '@shared/api';
import { Skyline } from '@shared/art';
import { birr, plural } from '@shared/format';
import { ChevronRight } from '@shared/icons';
import { askForNotifications } from '@shared/notifications';
import { useSession } from '@shared/session';
import { color, lift } from '@shared/theme';
import { clockText, minutesOfDay, partOfDay, timeText } from '@shared/time';
import { Avatar, Button, Card, Notice, Sun, T, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { RiderMap } from '../../components/RiderMap';
import { account, getAccepted, getAvailable, getEarnings, getPins, getRider, setDuty } from '../../lib/api';
import { useMyPosition } from '../../lib/useMyPosition';

function OffDuty({ earned, busy, onStart }: { earned: number; busy: boolean; onStart: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.ink }}>
      <StatusBar style="light" />
      {[[12, 250], [26, 310], [44, 262], [63, 300], [82, 240], [90, 330], [70, 215], [33, 372]].map(([x, y]) => (
        <View key={x} style={{ position: 'absolute', left: `${x}%`, top: y + top, width: 3, height: 3, borderRadius: 2, backgroundColor: color.card, opacity: 0.7 }} />
      ))}
      <View style={{ paddingTop: top + 40, paddingHorizontal: 20 }}>
        <T as="hero" style={{ color: color.card, fontSize: 52, lineHeight: 53 }}>You are off duty</T>
        <T style={{ color: color.onInk, fontSize: 19, lineHeight: 27, marginTop: 14 }}>{earned > 0 ? `Rest well. You made ${birr(earned)} today.` : 'Go on duty when you are ready to ride.'}</T>
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}><Sun size={220} style={{ alignSelf: 'center', marginBottom: -110 }} /><Skyline height={140} /></View>
      <View style={{ backgroundColor: '#5B2A4F', padding: 20, paddingTop: 26, marginTop: -1 }}>
        <T style={{ color: color.tint, textAlign: 'center', marginBottom: 16 }}>No deliveries will be offered to you.</T>
        <Button title="Go on duty" kind="sun" height={68} busy={busy} onPress={onStart} />
      </View>
    </View>
  );
}

export default function HomeScreen() {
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
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.ground }}>
        {error ? <Notice title="Could not load your day" message={error} action="Try again" onAction={reload} /> : <ActivityIndicator size="large" color={color.plum} />}
      </View>
    );
  }
  const { rider, available, accepted, earnings } = data;
  if (rider.status === 'offline') return <OffDuty earned={Number(earnings.today_earnings)} busy={busy} onStart={() => duty(true)} />;

  const now = minutesOfDay(new Date());
  const facts = [[birr(earnings.today_earnings), 'today'], [String(earnings.today_deliveries), 'delivered'], [birr(earnings.week_earnings), 'this week']];
  const current = accepted[0];
  return (
    <View style={{ flex: 1, backgroundColor: '#EFE7EC' }}>
      <View style={{ flex: 1 }}>
        <RiderMap me={me} pins={pins} target={picked} onPick={(id) => setPicked(id === picked ? undefined : id)} />
        <Card style={[lift, styles.row, { position: 'absolute', left: 16, right: 16, top: top + 10, gap: 12, padding: 12 }]}>
          <Avatar name={user?.name ?? 'Rider'} size={46} dark={false} />
          <View style={{ flex: 1 }}><T as="name">You are on duty</T><T as="small">{me ? 'Tap a restaurant to see the way' : 'Turn on location to see the way'}</T></View>
          <Pressable onPress={() => duty(false)} disabled={busy} accessibilityRole="switch" accessibilityLabel="On duty" accessibilityState={{ checked: true, busy }} style={{ width: 72, height: 44, borderRadius: 22, backgroundColor: color.ink, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 5, opacity: busy ? 0.6 : 1 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: color.sun }} />
          </Pressable>
        </Card>
      </View>
      <View style={{ backgroundColor: color.ground, borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -32, padding: 20, paddingTop: 22, boxShadow: '0 -10px 30px rgba(50,16,42,0.16)' }}>
        <View style={[styles.row, { justifyContent: 'space-between', gap: 12 }]}>
          <T as="title" accessibilityLiveRegion="polite" style={{ flex: 1, fontSize: 31, lineHeight: 33 }}>{current ? 'You have a delivery' : available.length ? `${plural(available.length, 'delivery', 'deliveries')} waiting` : 'Nothing waiting right now'}</T>
          <Sun size={82} time={clockText(now, clock)} label={partOfDay(now, clock)} />
        </View>
        {accepted.map((d) => (
          <Pressable key={d.order_id} onPress={() => router.push({ pathname: '/DeliveryScreen', params: { orderId: d.order_id } })} accessibilityRole="button" style={[styles.card, styles.row, { gap: 12, padding: 14, marginTop: 14 }]}>
            <View style={{ flex: 1 }}><T as="name" numberOfLines={1}>{d.restaurant_name} to {d.customer_name}</T><T as="small">{[d.order_status === 'on_the_way' ? 'With you' : d.order_status === 'ready' ? 'Ready to pick up' : 'Still cooking', d.promised_at && `due ${timeText(d.promised_at, clock)}`].filter(Boolean).join(', ')}</T></View>
            <T as="strong">Open</T><ChevronRight size={20} color={color.ink} />
          </Pressable>
        ))}
        <View style={[styles.card, { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 0, marginVertical: 14 }]}>
          {facts.map(([n, label]) => <View key={label} accessible style={{ flex: 1, alignItems: 'center' }}><T as="section" style={{ fontSize: 21 }}>{n}</T><T as="small" style={{ fontSize: 14 }}>{label}</T></View>)}
        </View>
        <Button title="See deliveries" height={62} disabled={!available.length} kind={current ? 'soft' : 'main'} onPress={() => router.push('/AvailableDeliveriesScreen')} />
      </View>
    </View>
  );
}
