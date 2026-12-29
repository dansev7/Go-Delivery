import { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Skyline } from '@shared/art';
import { color } from '@shared/theme';
import { birr, plural } from '@shared/format';
import { minutesOfDay, timeText } from '@shared/time';
import { Button, Card, Photo, Sun, T } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { askForNotifications } from '@shared/notifications';
import { account, getOrder } from '../../lib/api';
import { mealAt, momentAt } from '../../lib/day';
import { useSession } from '@shared/session';

export default function SuccessScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { data: order } = useLoad(() => getOrder(Number(orderId)));
  // The moment when somebody wants to know what happens to their food
  useEffect(() => { askForNotifications(account); }, []);
  const now = minutesOfDay(new Date());
  const moment = momentAt(now);
  const meal = mealAt(now);
  return (
    <View style={{ flex: 1, backgroundColor: moment.dark ? '#47203D' : moment.sky }}>
      <StatusBar style={moment.dark ? 'light' : 'dark'} />
      <T as="hero" style={{ paddingTop: top + 40, paddingHorizontal: 20, color: moment.dark ? color.card : color.ink }}>{`${order?.payment_method === 'cash' ? 'Done.' : 'Paid.'} The kitchen has your ${meal === 'food' ? 'order' : `${meal} order`}.`}</T>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Sun size={260} time={order?.promised_at ? timeText(order.promised_at, clock) : ' '} label="at your door" style={{ alignSelf: 'center', marginBottom: -48 }} />
        <Skyline height={120} fill={color.ink} />
      </View>
      <View style={{ backgroundColor: color.ink, paddingHorizontal: 20, paddingTop: 22, paddingBottom: bottom + 20, gap: 12, marginTop: -1 }}>
        {order && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
            <Photo image={order.restaurant_image} style={{ width: 60, height: 60, borderRadius: 16 }} />
            <View style={{ flex: 1 }}><T as="name">{order.restaurant_name}</T><T as="small">Order {order.order_id}, {plural(order.item_count, 'item')}</T></View>
            <T as="name">{birr(order.total_price)}</T>
          </Card>
        )}
        <Button title="Follow my order" kind="sun" height={62} onPress={() => router.replace({ pathname: '/OrderDetailScreen', params: { orderId } })} />
        <Button title="Back to food" kind="clear" height={48} onPress={() => router.replace('/HomeScreen')} />
      </View>
    </View>
  );
}
