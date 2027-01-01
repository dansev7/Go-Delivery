import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { birr } from '@shared/format';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { clockText, minutesOfDay } from '@shared/time';
import { Photo, T, Tag, useStyles } from '@shared/ui';
import type { FoundDish } from '../lib/api';
import { DEFAULT_MINUTES } from './RestaurantCard';

/** A dish with its restaurant, why it is shown, and when it could be here */
export function DishCard({ dish: d, width }: { dish: FoundDish; width?: number }) {
  const { tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { clock } = useSession();
  const by = clockText(minutesOfDay(new Date()) + (d.average_delivery_time || DEFAULT_MINUTES), clock);
  const go = () => router.push({ pathname: '/FoodDetailScreen', params: { restaurantId: d.restaurant_id, dishId: d.menu_item_id } });
  if (width) {
    return (
      <Pressable onPress={go} accessibilityRole="button" accessibilityLabel={`${d.name} from ${d.restaurant_name}, ${birr(d.price)}. ${d.reason ?? ''}`} style={({ pressed }) => [styles.card, { width, padding: 0, overflow: 'hidden', opacity: pressed ? 0.85 : 1 }]}>
        <Photo image={d.image} style={{ height: 118, borderRadius: 0 }} />
        <View style={{ padding: 13, gap: 2 }}>
          <T as="strong" numberOfLines={1}>{d.name}</T>
          <T as="small" numberOfLines={1}>{d.restaurant_name}</T>
          {d.reason ? <T as="small" numberOfLines={1} style={{ color: tone.good.fg }}>{d.reason}</T> : null}
          <View style={[styles.row, { justifyContent: 'space-between', marginTop: 4 }]}><T as="strong">{birr(d.price)}</T>{d.open && <T as="small">by {by}</T>}</View>
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={go} accessibilityRole="button" accessibilityLabel={`${d.name} from ${d.restaurant_name}, ${birr(d.price)}`} style={({ pressed }) => [styles.card, styles.row, { gap: 13, padding: 12, opacity: pressed ? 0.8 : 1 }]}>
      <Photo image={d.image} style={{ width: 78, height: 78, borderRadius: 12 }} />
      <View style={{ flex: 1 }}>
        <T as="name" numberOfLines={2} style={{ fontSize: 17 }}>{d.name}</T>
        <T as="small" numberOfLines={1}>{d.restaurant_name}</T>
        <View style={[styles.row, { gap: 10, marginTop: 4 }]}><T as="strong">{birr(d.price)}</T>{d.open ? <T as="small">by {by}</T> : <Tag title="Closed now" kind="quiet" />}</View>
      </View>
    </Pressable>
  );
}
