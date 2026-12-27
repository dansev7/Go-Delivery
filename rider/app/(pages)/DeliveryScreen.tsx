import { useMemo, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { errorText } from '@shared/api';
import { Map, Package, Phone, Store } from '@shared/icons';
import { useSession } from '@shared/session';
import { SlideButton } from '@shared/SlideButton';
import { color } from '@shared/theme';
import { minutesOfDay, partOfDay, timeText } from '@shared/time';
import { BackButton, Button, Loading, Notice, Screen, Sun, T, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { RiderMap } from '../../components/RiderMap';
import { Stops } from '../../components/Stops';
import { getAccepted, markDelivered } from '../../lib/api';
import { pointOf } from '../../lib/geo';
import { useMyPosition } from '../../lib/useMyPosition';

const mapsSearch = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

export default function DeliveryScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const orderId = Number(useLocalSearchParams<{ orderId: string }>().orderId);
  const me = useMyPosition();
  const [busy, setBusy] = useState(false);
  const { data, error, reload } = useLoad(getAccepted);
  const d = data?.find((o) => o.order_id === orderId);
  const pins = useMemo(() => {
    const p = d && pointOf(d);
    return p ? [{ id: 1, title: d.restaurant_name, ...p }] : [];
  }, [d]);

  if (!d) {
    return (
      <Screen>
        <BackButton style={{ marginBottom: 20 }} />
        {data ? <Notice title="This delivery is not yours any more" message="It was delivered or changed by the office." action="See deliveries" onAction={() => router.replace('/HomeScreen')} />
          : error ? <Notice title="Could not load the delivery" message={error} action="Try again" onAction={reload} /> : <Loading />}
      </Screen>
    );
  }

  const now = minutesOfDay(new Date());
  const night = now >= 18 * 60 + 30 || now < 6 * 60; // easier on the eyes while riding
  const [bg, ink] = night ? [color.ink, color.card] : [color.ground, color.ink];
  const soft = night ? { backgroundColor: '#5B2A4F' } : { backgroundColor: color.tint };
  const call = (phone: string | null) => phone && Linking.openURL(`tel:${phone}`);
  const late = d.promised_at ? new Date(d.promised_at) < new Date() : false;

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
    <Button title={title} icon={icon} kind={night ? 'clear' : 'soft'} height={56} onPress={onPress} style={[{ flex: 1, paddingHorizontal: 10 }, soft]} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={night ? 'light' : 'dark'} />
      <View style={{ height: 210 + top }}><RiderMap me={me} pins={pins} target={1} night={night} /></View>
      <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
      <Screen bleed bottom={20} footer={<View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: bottom + 16, backgroundColor: bg }}><SlideButton title="Slide when delivered" dark={night} busy={busy} onDone={finish} /></View>}>
        <View style={{ backgroundColor: bg, paddingHorizontal: 20, paddingTop: 20, flexGrow: 1 }}>
          <View style={[styles.row, { justifyContent: 'space-between', gap: 12 }]}>
            <View style={{ flex: 1 }}>
              <T as="title" style={{ color: ink }}>{late ? 'Running late' : 'Deliver by'}</T>
              <T style={{ color: night ? color.onInk : color.muted, marginTop: 4 }}>Already paid. Do not collect money.</T>
            </View>
            {d.promised_at && <Sun size={124} time={timeText(d.promised_at, clock)} label={partOfDay(minutesOfDay(new Date(d.promised_at)), clock)} />}
          </View>
          <View style={[styles.card, { marginTop: 16, padding: 18 }, night && { backgroundColor: '#47203D', boxShadow: undefined }]}>
            <Stops big dark={night} from={d.restaurant_name} fromDetail={`Order ${d.order_id}. ${d.restaurant_location}`} to={d.customer_name} toDetail={d.delivery_address} />
            <View style={[styles.row, { gap: 10, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: night ? '#6B3A5E' : color.line }]}><Package size={20} color={ink} /><T style={{ flex: 1, color: ink }}>{d.item_summary}</T></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
            {action(`Call ${d.customer_name.split(' ')[0]}`, Phone, () => call(d.phone_number))}
            {action('Open map', Map, () => Linking.openURL(mapsSearch(d.delivery_address)))}
          </View>
          {d.restaurant_phone && <View style={{ flexDirection: 'row', marginTop: 12 }}>{action(`Call ${d.restaurant_name}`, Store, () => call(d.restaurant_phone))}</View>}
        </View>
      </Screen>
    </View>
  );
}
