import { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@shared/theme';
import { birr, plural } from '@shared/format';
import { minutesOfDay, timeText } from '@shared/time';
import { Button, Card, Photo, T, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { askForNotifications } from '@shared/notifications';
import { account, getOrder } from '../../lib/api';
import { mealAt } from '../../lib/day';
import { useSession } from '@shared/session';

export default function SuccessScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { data: order } = useLoad(() => getOrder(Number(orderId)));
  // The moment when somebody wants to know what happens to their food
  useEffect(() => { askForNotifications(account); }, []);
  const meal = mealAt(minutesOfDay(new Date()));
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 32, paddingHorizontal: 20, paddingBottom: bottom + 20 }}>
      <T as="hero">{`${order?.payment_method === 'cash' ? 'Done.' : 'Paid.'} The kitchen has your ${meal === 'food' ? 'order' : `${meal} order`}.`}</T>
      <View style={[styles.band, styles.center, { flex: 1, marginVertical: 20 }]}>
        {order?.promised_at ? <TimePlate size={184} time={timeText(order.promised_at, clock)} label="at your door" /> : null}
      </View>
      <View style={{ gap: 12 }}>
        {order && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
            <Photo image={order.restaurant_image} style={{ width: 60, height: 60, borderRadius: 12 }} />
            <View style={{ flex: 1 }}><T as="name">{order.restaurant_name}</T><T as="small">Order {order.order_id}, {plural(order.item_count, 'item')}</T></View>
            <T as="name">{birr(order.total_price)}</T>
          </Card>
        )}
        <Button title="Follow my order" height={60} onPress={() => router.replace({ pathname: '/OrderDetailScreen', params: { orderId } })} />
        <Button title="Back to food" kind="soft" height={52} onPress={() => router.replace('/HomeScreen')} />
      </View>
    </View>
  );
}
