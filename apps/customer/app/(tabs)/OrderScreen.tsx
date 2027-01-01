import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from '@shared/icons';
import { useTheme } from '@shared/theme';
import { errorText } from '@shared/api';
import { birr, plural } from '@shared/format';
import { dayText, minutesOfDay, partOfDay, timeText } from '@shared/time';
import { Button, Card, Loading, Notice, Photo, Screen, T, Tag, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { isActive, needsPayment, statusOf } from '../../components/orderStatus';
import { getOrders, type Order } from '../../lib/api';
import { useCart } from '../../lib/cart';
import { sameAgain } from '../../lib/reorder';
import { mealAt } from '../../lib/day';
import { useSession } from '@shared/session';

function LiveOrder({ order, onPress }: { order: Order; onPress: () => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  const { clock } = useSession();
  const meal = mealAt(minutesOfDay(new Date(order.order_time)));
  const title = order.order_status === 'on_the_way' ? `Your ${meal} is on the way` : order.order_status === 'ready' ? `Your ${meal} is ready for the rider` : order.order_status === 'pending' ? 'Waiting for the restaurant' : `Your ${meal} is being made`;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${order.restaurant_name}. Follow`} style={({ pressed }) => [styles.band, { gap: 16, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.row, { gap: 14 }]}>
        <T as="title" style={{ flex: 1, fontSize: 24, lineHeight: 28 }}>{title}</T>
        {order.promised_at && <TimePlate size={92} time={timeText(order.promised_at, clock)} label={partOfDay(minutesOfDay(new Date(order.promised_at)), clock)} />}
      </View>
      <View style={[styles.row, { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, paddingHorizontal: 16, gap: 6 }]}>
        <T as="strong" numberOfLines={1} style={{ flex: 1 }}>{order.restaurant_name}, {plural(order.item_count, 'item')}</T>
        <T as="strong">Follow</T><ChevronRight size={19} color={color.text} />
      </View>
    </Pressable>
  );
}

export default function OrderScreen() {
  const styles = useStyles();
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
      <T as="title" style={{ marginBottom: 18 }}>Orders</T>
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
                <Photo image={o.restaurant_image} style={{ width: 76, height: 76, borderRadius: 12 }} />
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
