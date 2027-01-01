import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorText } from '@shared/api';
import { birr, plural } from '@shared/format';
import { Banknote, Package, PackageCheck, Soup, Star } from '@shared/icons';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { timeText } from '@shared/time';
import { BackButton, Button, Card, Loading, Notice, Photo, Screen, T, Tag, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { Stops } from '../../components/Stops';
import { accept, getAvailable, skip, type Delivery } from '../../lib/api';
import { kmText } from '@shared/geo';
import { useMyPosition } from '../../lib/useMyPosition';

export default function AvailableDeliveriesScreen() {
  const { color, tone } = useTheme();
  const styles = useStyles();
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
      <View style={[styles.row, { gap: 14, marginBottom: 16 }]}><BackButton /><T as="title" style={{ flex: 1, fontSize: 26 }}>{data ? plural(data.length, 'delivery', 'deliveries') : 'Deliveries'}</T></View>
      {!data && !error && <Loading />}
      {!data && error && <Notice title="Could not load deliveries" message={error} action="Try again" onAction={refresh} />}
      {data?.length === 0 && <Notice title="Nothing waiting right now" message="New deliveries show up here by themselves." />}
      <View style={{ gap: 14 }}>
        {current && (
          <>
            <Card style={{ gap: 16 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {data!.length > 1 && current === data![0] && current.distance_km !== null && <Tag title="Best for you now" kind="soon" icon={Star} />}
                {current.order_status === 'ready' ? <Tag title="Food is ready" kind="good" icon={PackageCheck} /> : <Tag title="Still cooking" kind="cook" icon={Soup} />}
                <Tag title={`Order ${current.order_id}, ${plural(current.item_count, 'item')}`} kind="quiet" icon={Package} />
              </View>
              <View style={[styles.row, { gap: 14 }]}>
                <View style={{ flex: 1 }}>
                  <T as="hero" style={{ fontSize: 46, lineHeight: 50, fontVariant: ['tabular-nums'] }}>{birr(current.delivery_fee)}</T>
                  <T style={{ color: color.muted }}>{['your pay for this delivery', away(current)].filter(Boolean).join(', ')}</T>
                </View>
                {current.promised_at && <TimePlate size={92} time={timeText(current.promised_at, clock)} label="due" />}
              </View>
              <Stops from={current.restaurant_name} fromDetail={current.restaurant_location} to={current.customer_name} toDetail={current.delivery_address} />
              {current.cash_to_collect && (
                <View style={[styles.row, { gap: 12, padding: 14, borderRadius: 12, backgroundColor: tone.info.bg }]}>
                  <Banknote size={22} color={tone.info.fg} /><T as="strong" style={{ flex: 1, color: tone.info.fg }}>{`Collect ${birr(current.cash_to_collect)} in cash at the door`}</T>
                </View>
              )}
            </Card>
            <Button title="Take this delivery" height={68} busy={taking === current.order_id} disabled={taking !== undefined && taking !== current.order_id} onPress={() => take(current)} />
            <Button title="Not this one" kind="soft" height={56} disabled={taking !== undefined} onPress={() => pass(current)} style={{ marginTop: -4 }} />
          </>
        )}
        {data?.filter((d) => d !== current).map((d) => (
          <Card key={d.order_id} style={[styles.row, { gap: 13, padding: 12 }]}>
            <Photo image={d.restaurant_image} style={{ width: 64, height: 64, borderRadius: 12 }} />
            <View style={{ flex: 1 }}>
              <T as="name" numberOfLines={1}>{d.restaurant_name}</T>
              <T as="small" numberOfLines={1}>to {d.delivery_address}</T>
              <T as="strong" style={{ fontSize: 15 }}>{[d.promised_at && `due ${timeText(d.promised_at, clock)}`, away(d)].filter(Boolean).join(', ')}</T>
            </View>
            <Button title={birr(d.delivery_fee)} kind="plain" height={50} style={{ paddingHorizontal: 14 }} onPress={() => setOpen(d.order_id)} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}
