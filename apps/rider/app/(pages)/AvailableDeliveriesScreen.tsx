import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorText } from '@shared/api';
import { birr, plural } from '@shared/format';
import { Banknote, Package, PackageCheck, Soup, Star } from '@shared/icons';
import { useSession } from '@shared/session';
import { color, lift } from '@shared/theme';
import { timeText } from '@shared/time';
import { BackButton, Button, Card, Loading, Notice, Photo, Screen, Sun, T, Tag, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { Stops } from '../../components/Stops';
import { accept, getAvailable, skip, type Delivery } from '../../lib/api';
import { kmText } from '@shared/geo';
import { useMyPosition } from '../../lib/useMyPosition';

export default function AvailableDeliveriesScreen() {
  const router = useRouter();
  const { clock } = useSession();
  const me = useMyPosition();
  const [taking, setTaking] = useState<number>();
  const [open, setOpen] = useState<number>();
  const { data, error, refreshing, refresh, reload } = useLoad(() => getAvailable(me), { every: 10000 });
  // The first list came before the phone knew where it is
  const located = Boolean(me);
  useEffect(() => { if (located) void reload(); }, [located, reload]);

  const pass = async (d: Delivery) => {
    try { await skip(d.order_id); } catch (e) { Alert.alert('Not skipped', errorText(e, 'Please try again.')); }
    setOpen(undefined);
    reload();
  };

  const take = async (d: Delivery) => {
    setTaking(d.order_id);
    try {
      await accept(d.order_id);
      router.replace({ pathname: '/DeliveryScreen', params: { orderId: d.order_id } });
    } catch (e) {
      Alert.alert('You did not get this one', errorText(e, 'Please try again.'));
      setTaking(undefined);
      reload();
    }
  };
  const away = (d: { distance_km: number | null }) => (d.distance_km === null ? null : `${kmText(d.distance_km)} from you`);
  const current = data?.find((d) => d.order_id === open) ?? data?.[0];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={[styles.row, { gap: 14, marginBottom: 16 }]}><BackButton /><T as="title" style={{ flex: 1, fontSize: 31 }}>{data ? plural(data.length, 'delivery', 'deliveries') : 'Deliveries'}</T></View>
      {!data && !error && <Loading />}
      {!data && error && <Notice title="Could not load deliveries" message={error} action="Try again" onAction={refresh} />}
      {data?.length === 0 && <Notice title="Nothing waiting right now" message="New deliveries show up here by themselves." />}
      <View style={{ gap: 14 }}>
        {current && (
          <View style={[{ backgroundColor: color.card, borderRadius: 28 }, lift]}>
            <Photo image={current.restaurant_image} style={{ height: 160, borderTopLeftRadius: 28, borderTopRightRadius: 28 }} />
            <View style={{ position: 'absolute', left: 14, top: 14, gap: 6 }}>
              <Tag title={`Order ${current.order_id}, ${plural(current.item_count, 'item')}`} kind="quiet" icon={Package} />
              {data!.length > 1 && current === data![0] && current.distance_km !== null && <Tag title="Best for you now" kind="soon" icon={Star} />}
              {current.order_status === 'ready' ? <Tag title="Ready now" kind="good" icon={PackageCheck} /> : <Tag title="Still cooking" kind="cook" icon={Soup} />}
              {current.cash_to_collect && <Tag title={`Collect ${birr(current.cash_to_collect)} in cash`} kind="soon" icon={Banknote} />}
            </View>
            {current.promised_at && <Sun size={100} time={timeText(current.promised_at, clock)} label="due" ring={color.card} style={{ position: 'absolute', right: 18, top: 100 }} />}
            <View style={{ padding: 18 }}>
              <T as="hero" style={{ fontSize: 44, lineHeight: 46 }}>{birr(current.delivery_fee)}</T>
              <T style={{ color: color.muted, marginTop: 4, marginBottom: 18 }}>{['for you', away(current)].filter(Boolean).join(', ')}</T>
              <Stops from={current.restaurant_name} fromDetail={current.restaurant_location} to={current.customer_name} toDetail={current.delivery_address} />
              <Button title="Take this delivery" height={64} busy={taking === current.order_id} disabled={taking !== undefined && taking !== current.order_id} onPress={() => take(current)} style={{ marginTop: 20 }} />
              <Button title="Not this one" kind="soft" height={50} disabled={taking !== undefined} onPress={() => pass(current)} style={{ marginTop: 10 }} />
            </View>
          </View>
        )}
        {data?.filter((d) => d !== current).map((d) => (
          <Card key={d.order_id} style={[styles.row, { gap: 13, padding: 12 }]}>
            <Photo image={d.restaurant_image} style={{ width: 66, height: 66, borderRadius: 18 }} />
            <View style={{ flex: 1 }}>
              <T as="name" numberOfLines={1}>{d.restaurant_name}</T>
              <T as="small" numberOfLines={1}>to {d.delivery_address}</T>
              <T as="strong" style={{ fontSize: 15 }}>{[d.promised_at && `due ${timeText(d.promised_at, clock)}`, away(d)].filter(Boolean).join(', ')}</T>
            </View>
            <Button title={birr(d.delivery_fee)} kind="soft" height={50} style={{ paddingHorizontal: 14 }} onPress={() => setOpen(d.order_id)} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}
