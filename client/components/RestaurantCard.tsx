import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { color, shadow } from '@shared/theme';
import { isOpenAt } from '@shared/time';
import { Photo, Rating, Sun, T } from '@shared/ui';
import type { Restaurant } from '../lib/api';

export const DEFAULT_MINUTES = 45;
/** Open, and not paused because the kitchen is too busy */
export const takesOrders = (r: Pick<Restaurant, 'opening_hours' | 'paused'>, minutes: number) => !r.paused && isOpenAt(r.opening_hours, minutes);

export function useOpenRestaurant() {
  const router = useRouter();
  return (r: Restaurant) => router.push({ pathname: '/MenuScreen', params: { restaurantId: r.restaurant_id } });
}

/** A restaurant with its photo. `time` and `label` say when food could arrive. */
export function RestaurantCard({ restaurant: r, time, label, small = false }: { restaurant: Restaurant; time: string; label: string; small?: boolean }) {
  const open = useOpenRestaurant();
  const about = [r.category, r.location].filter(Boolean).join(', ');
  return (
    <Pressable
      onPress={() => open(r)}
      accessibilityRole="button"
      accessibilityLabel={`${r.name}, ${about}, ${time} ${label}`}
      style={({ pressed }) => [{ backgroundColor: color.card, borderRadius: small ? 22 : 24, flex: small ? 1 : undefined, opacity: pressed ? 0.85 : 1 }, shadow]}
    >
      <Photo image={r.image ?? r.logo} style={{ height: small ? 128 : 196, borderTopLeftRadius: small ? 22 : 24, borderTopRightRadius: small ? 22 : 24 }} />
      <View style={{ position: 'absolute', left: 12, top: 12, backgroundColor: color.card, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5 }}>
        <Rating value={r.rating} count={r.rating_count} />
      </View>
      {small ? (
        <View style={{ padding: 13 }}>
          <T as="name" numberOfLines={1} style={{ fontSize: 17 }}>{r.name}</T>
          <T as="small" numberOfLines={1}>{r.category}</T>
          <T as="strong" style={{ marginTop: 2 }}>{label === 'min' ? `${time} min` : `by ${time}`}</T>
        </View>
      ) : (
        <>
          <Sun size={94} time={time} label={label} ring={color.card} style={{ position: 'absolute', right: 16, top: 136 }} />
          <View style={{ padding: 18, paddingTop: 15, paddingRight: 118 }}>
            <T as="section">{r.name}</T>
            <T as="small" numberOfLines={2}>{about}</T>
          </View>
        </>
      )}
    </Pressable>
  );
}
