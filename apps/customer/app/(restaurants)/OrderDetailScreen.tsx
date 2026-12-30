import { Alert, Linking, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Banknote, Check, House, Bike, PackageCheck, Phone, Soup, Store, type LucideIcon } from '@shared/icons';
import { Skyline } from '@shared/art';
import { errorText } from '@shared/api';
import { distance, kmText } from '@shared/geo';
import { color, tone } from '@shared/theme';
import { birr, plural } from '@shared/format';
import { dayText, minutesOfDay, partOfDay, timeText } from '@shared/time';
import { Avatar, BackButton, Button, Card, Loading, Notice, Photo, Screen, Sun, T, Tag, Tile, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { isActive, needsPayment, statusOf } from '../../components/orderStatus';
import { Totals } from '../../components/Totals';
import { cancelOrder, getOrder, getOrderItems, type OrderDetails } from '../../lib/api';
import { mealAt, momentAt } from '../../lib/day';
import { useSession } from '@shared/session';

const PROGRESS = { pending: 0.24, confirmed: 0.36, preparing: 0.48, ready: 0.56, on_the_way: 0.72, delivered: 1, cancelled: 0 };
const RADIUS = 145;

const headline = (o: OrderDetails, meal: string) => {
  if (o.order_status === 'cancelled') return 'This order was cancelled';
  if (o.order_status === 'delivered') return 'Delivered. Enjoy it!';
  if (needsPayment(o)) return 'Almost there. It is not paid yet';
  if (o.order_status === 'on_the_way') return `${o.rider_name?.split(' ')[0] ?? 'A rider'} is bringing your ${meal}`;
  if (o.order_status === 'pending') return `Waiting for ${o.restaurant_name}`;
  if (o.order_status === 'ready') return `Your ${meal} is ready for the rider`;
  return `${o.restaurant_name} is making your ${meal}`;
};

/** The sun travels from the restaurant to the door */
function Journey({ order, sky, dark }: { order: OrderDetails; sky: string; dark: boolean }) {
  const { width } = useWindowDimensions();
  const { clock } = useSession();
  const [cx, cy] = [width / 2, 190];
  const at = (f: number) => [cx - RADIUS * Math.cos(Math.PI * f), cy - RADIUS * Math.sin(Math.PI * f)];
  const f = PROGRESS[order.order_status];
  const [[x0, y0], [sx, sy], [x1, y1]] = [at(0.02), at(f), at(0.98)];
  const ink = dark ? color.card : color.ink;
  const time = order.order_status === 'delivered' ? order.delivery_time : order.promised_at;
  const pin = (x: number, Icon: LucideIcon) => <View style={[styles.center, { position: 'absolute', left: x - 23, top: cy - 16, width: 46, height: 46, borderRadius: 15, backgroundColor: dark ? color.card : color.ink }]}><Icon size={24} color={dark ? color.ink : color.card} /></View>;
  return (
    <View style={{ height: 262, backgroundColor: sky, justifyContent: 'flex-end' }}>
      <Skyline height={96} fill={dark ? '#5B2A4F' : 'rgba(50,16,42,0.14)'} lit={dark} />
      <Svg width={width} height={262} style={{ position: 'absolute' }} aria-hidden>
        <Path d={`M${x0} ${y0}A${RADIUS} ${RADIUS} 0 0 1 ${sx} ${sy}`} stroke={ink} strokeWidth={5} strokeLinecap="round" fill="none" />
        {f < 1 && <Path d={`M${sx} ${sy}A${RADIUS} ${RADIUS} 0 0 1 ${x1} ${y1}`} stroke={ink} strokeWidth={5} strokeDasharray="1 13" strokeLinecap="round" fill="none" />}
      </Svg>
      {pin(x0, Store)}{pin(x1, House)}
      <Sun size={108} time={time ? timeText(time, clock) : ' '} label={time ? partOfDay(minutesOfDay(new Date(time)), clock) : undefined} style={{ position: 'absolute', left: Math.min(sx, width - 62) - 54, top: Math.max(sy, 58) - 54 }} />
    </View>
  );
}

export default function OrderDetailScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const orderId = Number(useLocalSearchParams<{ orderId: string }>().orderId);
  const { data, error, refreshing, refresh } = useLoad(async () => {
    const [order, items] = await Promise.all([getOrder(orderId), getOrderItems(orderId)]);
    return { order, items };
  }, { every: 10000 });

  if (!data) return <Screen><BackButton style={{ marginBottom: 20 }} />{error ? <Notice title="Could not load this order" message={error} action="Try again" onAction={refresh} /> : <Loading />}</Screen>;
  const { order, items } = data;
  const ordered = minutesOfDay(new Date(order.order_time));
  const moment = momentAt(ordered);
  const live = isActive(order);
  const cancelled = order.order_status === 'cancelled';
  const time = (value: string | null) => (value ? timeText(value, clock) : '');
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
    <Screen bleed refreshing={refreshing} onRefresh={refresh} bottom={bottom + 28}>
      <View style={{ backgroundColor: moment.sky, paddingTop: top + 10, paddingHorizontal: 16, flexDirection: 'row', gap: 14, minHeight: top + 84 }}>
        <BackButton />
        <T as="title" accessibilityLiveRegion="polite" style={{ flex: 1, fontSize: 29, lineHeight: 31, paddingTop: 2, color: moment.dark ? color.card : color.ink }}>{headline(order, mealAt(ordered))}</T>
      </View>
      {cancelled ? <View style={{ height: 60, backgroundColor: moment.sky }} /> : <Journey order={order} sky={moment.sky} dark={moment.dark} />}

      <View style={{ paddingHorizontal: 20, marginTop: -28, gap: 12 }}>
        {needsPayment(order) && <Button title={`Pay ${birr(order.total_price)}`} height={62} onPress={() => router.push({ pathname: '/PaymentScreen', params: { orderId } })} />}
        {!cancelled && (
          <Card style={{ paddingVertical: 10 }}>
            {steps.map(([Icon, title, when, done], i) => {
              const current = live && i === now;
              return (
                <View key={i} style={[styles.row, { gap: 13, paddingVertical: 7 }]}>
                  <View style={[styles.center, { width: 40, height: 40, borderRadius: 13, backgroundColor: current ? color.sun : done ? color.plum : '#EFE6EC' }]}><Icon size={20} color={current ? color.ink : done ? color.card : color.muted} /></View>
                  <T as={current ? 'name' : 'body'} style={{ flex: 1, fontSize: 17, color: done ? color.ink : color.muted }}>{title}</T>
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
            {order.rider_phone && <Button title="Call" icon={Phone} height={50} onPress={() => Linking.openURL(`tel:${order.rider_phone}`)} />}
          </Card>
        )}
        {live && cash && <Card style={[styles.row, { gap: 13, padding: 14 }]}><Tile icon={Banknote} bg={tone.soon.bg} fg={tone.soon.fg} /><T as="strong" style={{ flex: 1 }}>{`Have ${birr(order.total_price)} in cash ready for the rider`}</T></Card>}
        <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
          {items.map((item) => (
            <View key={item.order_item_id} style={[styles.row, styles.divider, { gap: 13, paddingVertical: 10 }]}>
              <Photo image={item.image} style={{ width: 54, height: 54, borderRadius: 14 }} />
              <View style={{ flex: 1 }}><T as="strong">{item.quantity} {item.name}</T>{item.options.length > 0 && <T as="small">{item.options.map((o) => o.name).join(', ')}</T>}{item.note ? <T as="small">“{item.note}”</T> : null}<T as="small">{birr(Number(item.price) * item.quantity)}</T></View>
              {order.order_status === 'delivered' && <Button title="Rate it" kind="soft" height={44} onPress={() => router.push({ pathname: '/ReviewScreen', params: { itemId: item.menu_item_id, itemName: item.name, itemImage: item.image ?? '', from: `${order.restaurant_name}, ${dayText(order.order_time)}` } })} />}
            </View>
          ))}
          <Totals food={order.food_price} discount={order.discount} fee={order.customer_fee} total={order.total_price} code={order.promo_code} />
        </Card>
        <Card style={{ gap: 4 }}>
          <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 6 }]}><T as="strong">Order {order.order_id}</T><Tag {...statusOf(order)} /></View>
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
