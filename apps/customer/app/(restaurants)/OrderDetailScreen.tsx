import { Alert, Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banknote, Check, House, Bike, PackageCheck, Phone, Soup, type LucideIcon } from '@shared/icons';
import { errorText } from '@shared/api';
import { distance, kmText } from '@shared/geo';
import { useTheme } from '@shared/theme';
import { birr, plural } from '@shared/format';
import { dayText, minutesOfDay, timeText } from '@shared/time';
import { Avatar, BackButton, Button, Card, Loading, Notice, Photo, Screen, T, Tag, Tile, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { isActive, needsPayment, statusOf } from '../../components/orderStatus';
import { Totals } from '../../components/Totals';
import { cancelOrder, getOrder, getOrderItems, type OrderDetails } from '../../lib/api';
import { mealAt } from '../../lib/day';
import { useSession } from '@shared/session';

const headline = (o: OrderDetails, meal: string) => {
  if (o.order_status === 'cancelled') return 'This order was cancelled';
  if (o.order_status === 'delivered') return 'Delivered. Enjoy it!';
  if (needsPayment(o)) return 'Almost there. It is not paid yet';
  if (o.order_status === 'on_the_way') return `${o.rider_name?.split(' ')[0] ?? 'A rider'} is bringing your ${meal}`;
  if (o.order_status === 'pending') return `Waiting for ${o.restaurant_name}`;
  if (o.order_status === 'ready') return `Your ${meal} is ready for the rider`;
  return `${o.restaurant_name} is making your ${meal}`;
};

export default function OrderDetailScreen() {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const orderId = Number(useLocalSearchParams<{ orderId: string }>().orderId);
  const { data, error, refreshing, refresh } = useLoad(async () => {
    const [order, items] = await Promise.all([getOrder(orderId), getOrderItems(orderId)]);
    return { order, items };
  }, { every: 10000 });

  if (!data) return <Screen><BackButton style={{ marginBottom: 20 }} />{error ? <Notice title="Could not load this order" message={error} action="Try again" onAction={refresh} /> : <Loading />}</Screen>;
  const { order, items } = data;
  const ordered = minutesOfDay(new Date(order.order_time));
  const live = isActive(order);
  const cancelled = order.order_status === 'cancelled';
  const time = (value: string | null) => (value ? timeText(value, clock) : '');
  const arrives = order.order_status === 'delivered' ? order.delivery_time : order.promised_at;
  const cash = order.payment_method === 'cash';
  const rider = order.rider_name?.split(' ')[0];
  const near = order.rider_latitude !== null && order.rider_longitude !== null && order.latitude !== null && order.longitude !== null
    ? distance({ latitude: order.rider_latitude, longitude: order.rider_longitude }, { latitude: order.latitude, longitude: order.longitude }) : null;
  const cancel = () => Alert.alert('Cancel this order?', order.payment_status === 'paid' ? `You get all your ${birr(order.total_price)} back.` : 'The restaurant has not started yet.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Cancel order', style: 'destructive', onPress: async () => { try { await cancelOrder(orderId); } catch (e) { Alert.alert('Not cancelled', errorText(e, 'Please try again.')); } refresh(); } },
  ]);
  const steps: [LucideIcon, string, string, boolean][] = [
    cash ? [Check, 'Order sent', time(order.order_time), true] : [Check, needsPayment(order) ? 'Not paid yet' : `Paid ${birr(order.total_price)}`, time(order.paid_at), order.payment_status === 'paid'],
    [Soup, `${order.restaurant_name} accepted`, time(order.confirmed_at), Boolean(order.confirmed_at)],
    [PackageCheck, 'Food is ready', time(order.ready_at), Boolean(order.ready_at ?? order.picked_up_at)],
    [Bike, order.picked_up_at ? `${rider ?? 'The rider'} is on the way` : rider ? `${rider} will bring it` : 'On the way', time(order.picked_up_at), Boolean(order.picked_up_at)],
    [House, 'At your door', order.delivery_time ? time(order.delivery_time) : order.promised_at ? `about ${time(order.promised_at)}` : '', order.order_status === 'delivered'],
  ];
  const now = steps.reduce((last, s, i) => (s[3] ? i : last), -1);

  return (
    <Screen wide refreshing={refreshing} onRefresh={refresh} bottom={bottom + 28}>
      <View style={{ paddingTop: 8, paddingHorizontal: 20, gap: 12 }}>
        <View style={[styles.row, { gap: 12 }]}><BackButton /><T as="name" style={{ flex: 1 }}>Order {order.order_id}</T><Tag {...statusOf(order)} /></View>
        <View style={[styles.band, styles.row, { gap: 14, marginTop: 4 }]}>
          <T as="title" accessibilityLiveRegion="polite" style={{ flex: 1, fontSize: 26, lineHeight: 30 }}>{headline(order, mealAt(ordered))}</T>
          {!cancelled && arrives && <TimePlate size={96} time={time(arrives)} label={order.order_status === 'delivered' ? 'delivered' : 'at your door'} />}
        </View>
        {needsPayment(order) && <Button title={`Pay ${birr(order.total_price)}`} height={60} onPress={() => router.push({ pathname: '/PaymentScreen', params: { orderId } })} />}
        {!cancelled && (
          <Card style={{ paddingVertical: 10 }}>
            {steps.map(([Icon, title, when, done], i) => {
              const current = live && i === now;
              return (
                <View key={i} style={[styles.row, { gap: 13, paddingVertical: 7 }]}>
                  <View style={[styles.center, { width: 40, height: 40, borderRadius: 10, backgroundColor: done ? color.accent : color.surface2 }]}><Icon size={20} color={done ? color.onAccent : color.muted} /></View>
                  <T as={current ? 'name' : 'body'} style={{ flex: 1, fontSize: 17, color: done ? color.text : color.muted }}>{title}</T>
                  <T as="small">{when}</T>
                </View>
              );
            })}
          </Card>
        )}
        {order.rider_name && live && (
          <Card style={[styles.row, { gap: 13, padding: 13 }]}>
            <Avatar name={order.rider_name} />
            <View style={{ flex: 1 }}><T as="name">{order.rider_name}</T><T as="small">{near !== null ? `${kmText(near)} from you${order.arrives_in !== null ? `, about ${plural(order.arrives_in, 'minute')}` : ''}` : order.rider_vehicle ? `Comes by ${order.rider_vehicle}` : 'Your rider'}</T></View>
            {order.rider_phone && <Button title="Call" icon={Phone} kind="plain" height={50} onPress={() => Linking.openURL(`tel:${order.rider_phone}`)} />}
          </Card>
        )}
        {live && cash && <Card style={[styles.row, { gap: 13, padding: 14 }]}><Tile icon={Banknote} bg={tone.info.bg} fg={tone.info.fg} /><T as="strong" style={{ flex: 1 }}>{`Have ${birr(order.total_price)} in cash ready for the rider`}</T></Card>}
        <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
          {items.map((item) => (
            <View key={item.order_item_id} style={[styles.row, styles.divider, { gap: 13, paddingVertical: 10 }]}>
              <Photo image={item.image} style={{ width: 54, height: 54, borderRadius: 12 }} />
              <View style={{ flex: 1 }}><T as="strong">{item.quantity} {item.name}</T>{item.options.length > 0 && <T as="small">{item.options.map((o) => o.name).join(', ')}</T>}{item.note ? <T as="small">“{item.note}”</T> : null}<T as="small">{birr(Number(item.price) * item.quantity)}</T></View>
              {order.order_status === 'delivered' && <Button title="Rate it" kind="soft" height={44} onPress={() => router.push({ pathname: '/ReviewScreen', params: { itemId: item.menu_item_id, itemName: item.name, itemImage: item.image ?? '', from: `${order.restaurant_name}, ${dayText(order.order_time)}` } })} />}
            </View>
          ))}
          <Totals food={order.food_price} discount={order.discount} fee={order.customer_fee} total={order.total_price} code={order.promo_code} />
        </Card>
        <Card style={{ gap: 4 }}>
          <T as="strong" style={{ marginBottom: 6 }}>Order {order.order_id}</T>
          <T as="small">{dayText(order.order_time)}, {time(order.order_time)}</T>
          <T as="small">To {order.delivery_address}</T>
          {order.cancel_reason ? <T as="small">Reason: {order.cancel_reason}</T> : null}
          {order.order_status === 'cancelled' && order.payment_status === 'paid' && <T as="small">You get your {birr(order.total_price)} back.</T>}
          {order.payment_status === 'refunded' && <T as="small">We returned your {birr(order.total_price)}.</T>}
        </Card>
        {order.placed && <Button title="Something went wrong" kind="plain" onPress={() => router.push({ pathname: '/ComplainScreen', params: { orderId } })} />}
        {order.order_status === 'pending' && <Button title="Cancel order" kind="danger" onPress={cancel} />}
        {order.restaurant_phone && <Button title={`Call ${order.restaurant_name}`} icon={Phone} kind="plain" onPress={() => Linking.openURL(`tel:${order.restaurant_phone}`)} />}
      </View>
    </Screen>
  );
}
