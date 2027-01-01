import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorText } from '@shared/api';
import { Banknote, Check, Map, Package, Phone, Store } from '@shared/icons';
import { useSession } from '@shared/session';
import { birr } from '@shared/format';
import { SlideButton } from '@shared/SlideButton';
import { useTheme } from '@shared/theme';
import { timeText } from '@shared/time';
import { BackButton, Button, Loading, Notice, Screen, T, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { RiderMap } from '../../components/RiderMap';
import { Stops } from '../../components/Stops';
import { getAccepted, markDelivered, markPickedUp, release, sendPosition } from '../../lib/api';
import type { Point } from '@shared/geo';
import { pointOf } from '../../lib/geo';
import { useMyPosition } from '../../lib/useMyPosition';

/** Google Maps with the way there; an exact spot is better than words */
const directions = (place: string, spot: Point | null) => `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(spot ? `${spot.latitude},${spot.longitude}` : place)}`;
const SHARE_EVERY = 20000;
const STAGES = ['To the restaurant', 'Pick up', 'To the customer'];

export default function DeliveryScreen() {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const orderId = Number(useLocalSearchParams<{ orderId: string }>().orderId);
  const me = useMyPosition();
  const [busy, setBusy] = useState(false);
  const { data, error, reload } = useLoad(getAccepted, { every: 15000 });
  const d = data?.find((o) => o.order_id === orderId);
  const pickedUp = d?.order_status === 'on_the_way';
  const restaurant = d ? pointOf(d) : null;
  const door = d ? pointOf({ latitude: d.customer_latitude, longitude: d.customer_longitude }) : null;
  const pins = useMemo(() => [
    ...(restaurant && d ? [{ id: 1, title: d.restaurant_name, ...restaurant }] : []),
    ...(door && d ? [{ id: 2, title: d.customer_name, home: true, ...door }] : []),
    // The points are read from `d`
  ], [d?.order_id, restaurant?.latitude, restaurant?.longitude, door?.latitude, door?.longitude]);

  // While the food is moving, the customer sees how far it is
  const position = useRef(me);
  position.current = me;
  useEffect(() => {
    if (!pickedUp) return undefined;
    const share = () => { if (position.current) sendPosition(position.current).catch(() => {}); };
    share();
    const timer = setInterval(share, SHARE_EVERY);
    return () => clearInterval(timer);
  }, [pickedUp]);

  if (!d) {
    return (
      <Screen>
        <BackButton style={{ marginBottom: 20 }} />
        {data ? <Notice title="This delivery is not yours any more" message="It was delivered or changed by the office." action="See deliveries" onAction={() => router.replace('/HomeScreen')} />
          : error ? <Notice title="Could not load the delivery" message={error} action="Try again" onAction={reload} /> : <Loading />}
      </Screen>
    );
  }

  const cash = d.cash_to_collect;
  // Where this delivery stands, from what the order already says
  const stage = pickedUp ? 2 : d.order_status === 'ready' ? 1 : 0;
  const call = (phone: string | null) => phone && Linking.openURL(`tel:${phone}`);
  const late = d.promised_at ? new Date(d.promised_at) < new Date() : false;

  const pickUp = async () => {
    setBusy(true);
    try {
      await markPickedUp(orderId);
      await reload();
    } catch (e) {
      Alert.alert('Not saved yet', errorText(e, 'Please slide again.'));
    }
    setBusy(false);
  };
  const giveBack = () => Alert.alert('Give this delivery back?', 'Another rider can take it then. Do this only when you really cannot go.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Give it back', style: 'destructive', onPress: async () => { try { await release(orderId); router.replace('/HomeScreen'); } catch (e) { Alert.alert('Not possible', errorText(e, 'Please try again.')); } } },
  ]);
  const finish = async () => {
    setBusy(true);
    try {
      await markDelivered(orderId);
      router.replace({ pathname: '/DoneScreen', params: { fee: d.delivery_fee, customer: d.customer_name, promised: d.promised_at ?? '' } });
    } catch (e) {
      Alert.alert('Not saved yet', errorText(e, 'Please slide again.'));
      setBusy(false);
    }
  };
  const action = (title: string, icon: typeof Phone, onPress: () => void) => (
    <Button title={title} icon={icon} kind="plain" height={60} onPress={onPress} style={{ flex: 1, paddingHorizontal: 10 }} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ height: 200 + top }}><RiderMap me={me} pins={pins} target={pickedUp && door ? 2 : 1} /></View>
      <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
      <Screen bleed bottom={20} footer={<View style={[styles.bottomBar, { paddingTop: 12, paddingBottom: bottom + 14 }]}><SlideButton key={String(pickedUp)} title={!pickedUp ? 'Slide when picked up' : cash ? 'Slide when paid' : 'Slide when delivered'} busy={busy} onDone={pickedUp ? finish : pickUp} /></View>}>
        <View style={{ paddingHorizontal: 20, paddingTop: 16, flexGrow: 1 }}>
          <View accessible accessibilityLabel={`Step ${stage + 1} of 3: ${STAGES[stage]}`} style={{ flexDirection: 'row', gap: 6 }}>
            {STAGES.map((name, i) => (
              <View key={name} style={{ flex: 1, gap: 6 }}>
                <View style={{ height: 5, borderRadius: 3, backgroundColor: i < stage ? tone.good.fg : i === stage ? color.strong : color.border }} />
                <View style={[styles.row, { gap: 4 }]}>{i < stage && <Check size={14} color={tone.good.fg} strokeWidth={3} />}<T as={i === stage ? 'strong' : 'small'} style={{ fontSize: 13, lineHeight: 17 }}>{name}</T></View>
              </View>
            ))}
          </View>
          <View style={[styles.row, { justifyContent: 'space-between', gap: 12, marginTop: 16 }]}>
            <View style={{ flex: 1 }}>
              <T as="title">{late ? 'Running late' : pickedUp ? 'Deliver by' : d.order_status === 'ready' ? 'Food is ready' : 'Go to the restaurant'}</T>
              <T style={{ color: color.muted, marginTop: 4 }}>{!pickedUp && d.order_status !== 'ready' ? 'The kitchen is still busy with it.' : cash ? `Collect ${birr(cash)} in cash.` : 'Already paid. Do not collect money.'}</T>
            </View>
            {d.promised_at && <TimePlate size={100} time={timeText(d.promised_at, clock)} label="due" />}
          </View>
          {cash && (
            <View style={[styles.row, { gap: 14, marginTop: 16, padding: 16, borderRadius: 16, backgroundColor: tone.info.bg }]}>
              <Banknote size={28} color={tone.info.fg} />
              <View style={{ flex: 1 }}><T as="section" style={{ color: tone.info.fg }}>{birr(cash)} in cash</T><T style={{ color: tone.info.fg }}>From {d.customer_name}, at the door</T></View>
            </View>
          )}
          <View style={[styles.card, { marginTop: 16, padding: 18 }]}>
            <Stops big from={d.restaurant_name} fromDetail={`Order ${d.order_id}. ${d.restaurant_location}`} to={d.customer_name} toDetail={d.note ? `${d.delivery_address}\n${d.note}` : d.delivery_address} />
            <View style={[styles.row, { gap: 10, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: color.border }]}><Package size={20} color={color.text} /><T style={{ flex: 1 }}>{d.item_summary}</T></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
            {action('Directions', Map, () => Linking.openURL(pickedUp ? directions(d.delivery_address, door) : directions(`${d.restaurant_name}, ${d.restaurant_location}`, restaurant)))}
            {action(`Call ${d.customer_name.split(' ')[0]}`, Phone, () => call(d.phone_number))}
          </View>
          {d.restaurant_phone && <View style={{ flexDirection: 'row', marginTop: 12 }}>{action(`Call ${d.restaurant_name}`, Store, () => call(d.restaurant_phone))}</View>}
          {!pickedUp && <Button title="Give this delivery back" kind="soft" height={52} onPress={giveBack} style={{ marginTop: 12 }} />}
        </View>
      </Screen>
    </View>
  );
}
