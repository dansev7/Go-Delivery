import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { isOpenAt } from '@shared/time';
import { Photo, Rating, T, TimePlate, useStyles } from '@shared/ui';
import type { Restaurant } from '../lib/api';

export const DEFAULT_MINUTES = 45;
/** Open, and not paused because the kitchen is too busy */
export const takesOrders = (r: Pick<Restaurant, 'opening_hours' | 'paused'>, minutes: number) => !r.paused && isOpenAt(r.opening_hours, minutes);

export function useOpenRestaurant() {
  const router = useRouter();
  return (r: Restaurant) => router.push({ pathname: '/MenuScreen', params: { restaurantId: r.restaurant_id } });
}

/** A restaurant with its photo. `time` and `label` say when food could arrive. `small` is a row in a list. */
export function RestaurantCard({ restaurant: r, time, label, small = false }: { restaurant: Restaurant; time: string; label: string; small?: boolean }) {
  const styles = useStyles();
  const open = useOpenRestaurant();
  const about = [r.category, r.location].filter(Boolean).join(', ');
  return (
    <Pressable
      onPress={() => open(r)}
      accessibilityRole="button"
      accessibilityLabel={`${r.name}, ${about}, ${time} ${label}`}
      style={({ pressed }) => [styles.card, { padding: 0, overflow: 'hidden', opacity: pressed ? 0.85 : 1 }, small && { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 12 }]}
    >
      <Photo image={r.image ?? r.logo} style={small ? { width: 76, height: 76, borderRadius: 12 } : { height: 172 }} />
      <View style={[styles.row, { flex: 1, gap: 12 }, !small && { padding: 16 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T as={small ? 'name' : 'section'} numberOfLines={1}>{r.name}</T>
          <View style={[styles.row, { gap: 8 }]}><Rating value={r.rating} count={r.rating_count} /><T as="small" numberOfLines={1} style={{ flex: 1 }}>{small ? r.category : about}</T></View>
        </View>
        <TimePlate size={small ? 64 : 76} time={time} label={label} />
      </View>
    </Pressable>
  );
}
