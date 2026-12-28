import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from '@shared/icons';
import { Skyline } from '@shared/art';
import { color, shadow } from '@shared/theme';
import { errorText } from '@shared/api';
import { birr, plural } from '@shared/format';
import { dayText, minutesOfDay, partOfDay, timeText } from '@shared/time';
import { Button, Card, Loading, Notice, Photo, Screen, Sun, T, Tag, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { isActive, needsPayment, statusOf } from '../../components/orderStatus';
import { getOrders, type Order } from '../../lib/api';
import { useCart } from '../../lib/cart';
import { sameAgain } from '../../lib/reorder';
import { mealAt, momentAt } from '../../lib/day';
import { useSession } from '@shared/session';

function LiveOrder({ order, onPress }: { order: Order; onPress: () => void }) {
  const { clock } = useSession();
  const ordered = minutesOfDay(new Date(order.order_time));
  const moment = momentAt(ordered);
  const ink = moment.dark ? color.card : color.ink;
  const title = order.order_status === 'on_the_way' ? `Your ${mealAt(ordered)} is on the way` : order.order_status === 'ready' ? `Your ${mealAt(ordered)} is ready for the rider` : order.order_status === 'pending' ? 'Waiting for the restaurant' : `Your ${mealAt(ordered)} is being made`;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${order.restaurant_name}. Follow`} style={[{ height: 216, borderRadius: 28, backgroundColor: moment.sky, overflow: 'hidden', justifyContent: 'flex-end' }, shadow]}>
      <Skyline height={84} fill={moment.dark ? '#5B2A4F' : 'rgba(50,16,42,0.14)'} lit={moment.dark} />
      <T as="title" style={{ position: 'absolute', left: 20, top: 20, width: 190, fontSize: 27, lineHeight: 29, color: ink }}>{title}</T>
      {order.promised_at && <Sun size={114} time={timeText(order.promised_at, clock)} label={partOfDay(minutesOfDay(new Date(order.promised_at)), clock)} style={{ position: 'absolute', right: 18, top: 22 }} />}
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, height: 52, borderRadius: 17, backgroundColor: color.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}>
        <T as="strong" numberOfLines={1} style={{ flex: 1 }}>{order.restaurant_name}, {plural(order.item_count, 'item')}</T>
        <T as="strong">Follow</T><ChevronRight size={19} color={color.ink} />
      </View>
    </Pressable>
  );
}

export default function OrderScreen() {
  const router = useRouter();
  const cart = useCart();
  const { data, error, refreshing, refresh } = useLoad(getOrders, { every: 10000 });
  const open = (o: Order) => router.push({ pathname: '/OrderDetailScreen', params: { orderId: o.order_id } });
  const [again, setAgain] = useState<number>();
  const reorder = async (o: Order) => {
    setAgain(o.order_id);
    try {
      const { place, lines, missing } = await sameAgain(o);
      if (!lines.length) return Alert.alert('Not on the menu any more', 'Have a look at what they cook now.', [{ text: 'See the menu', onPress: () => router.push({ pathname: '/MenuScreen', params: { restaurantId: o.restaurant_id } }) }, { text: 'Close', style: 'cancel' }]);
      cart.replace(place, lines, () => {
        router.push('/CheckoutScreen');
        if (missing.length) Alert.alert('Some dishes are missing', `${missing.join(', ')} cannot be ordered now, or the options have changed.`);
      });
    } catch (e) {
      Alert.alert('Could not order again', errorText(e, 'Please try again.'));
    } finally {
      setAgain(undefined);
    }
  };
  const live = (data ?? []).filter(isActive);
  const others = (data ?? []).filter((o) => !isActive(o));
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <T as="hero" style={{ marginBottom: 18 }}>Orders</T>
      {!data && !error && <Loading rows={4} />}
      {!data && error && <Notice title="Could not load your orders" message={error} action="Try again" onAction={refresh} />}
      {data?.length === 0 && <Notice title="No orders yet" message="Your first one will show up here, with the time it arrives." action="See what is open" onAction={() => router.navigate('/HomeScreen')} />}
      <View style={{ gap: 14 }}>{live.map((o) => <LiveOrder key={o.order_id} order={o} onPress={() => open(o)} />)}</View>
      {others.length > 0 && <T as="section" style={{ marginTop: live.length ? 26 : 0, marginBottom: 12 }}>{live.length ? 'Before' : 'Your orders'}</T>}
      <View style={{ gap: 12 }}>
        {others.map((o) => {
          const { title, kind } = statusOf(o);
          return (
            <Card key={o.order_id} style={{ padding: 14 }}>
              <Pressable onPress={() => open(o)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 14 }}>
                <Photo image={o.restaurant_image} style={{ width: 78, height: 78, borderRadius: 18 }} />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}><T as="name" numberOfLines={1} style={{ flex: 1 }}>{o.restaurant_name}</T><T as="strong">{birr(o.total_price)}</T></View>
                  <T as="small" numberOfLines={1}>{o.item_summary}</T>
                  <T as="small">{dayText(o.order_time)}</T>
                </View>
              </Pressable>
              <View style={[styles.row, { gap: 10, marginTop: 12 }]}>
                <View style={{ flex: 1 }}><Tag title={title} kind={kind} /></View>
                {needsPayment(o)
                  ? <Button title="Pay now" height={46} onPress={() => router.push({ pathname: '/PaymentScreen', params: { orderId: o.order_id } })} />
                  : <Button title="Order again" kind="soft" height={46} busy={again === o.order_id} onPress={() => reorder(o)} />}
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
