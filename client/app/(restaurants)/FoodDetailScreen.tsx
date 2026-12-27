import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, shadow } from '@shared/theme';
import { birr, plural } from '@shared/format';
import { BackButton, Button, Card, Loading, Notice, Photo, Screen, Stars, Stepper, T, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { getMenu, getRestaurants } from '../../lib/api';
import { useCart } from '../../lib/cart';

export default function FoodDetailScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ restaurantId: string; dishId: string }>();
  const [restaurantId, dishId] = [Number(params.restaurantId), Number(params.dishId)];
  const cart = useCart();
  const [quantity, setQuantity] = useState(Math.max(1, cart.quantityOf(dishId)));
  const { data, error, reload } = useLoad(async () => {
    const [restaurants, menu] = await Promise.all([getRestaurants(), getMenu(restaurantId)]);
    return { place: restaurants.find((r) => r.restaurant_id === restaurantId), dish: menu.find((d) => d.menu_item_id === dishId) };
  });

  if (!data) return <Screen><BackButton style={{ marginBottom: 20 }} />{error ? <Notice title="Could not load this dish" message={error} action="Try again" onAction={reload} /> : <Loading />}</Screen>;
  const { place, dish } = data;
  if (!place || !dish) return <Screen><BackButton /><Notice title="Sold out" message="This dish is not on the menu right now." action="Back to the menu" onAction={() => router.back()} /></Screen>;

  const inCart = cart.quantityOf(dishId) > 0;
  return (
    <Screen
      bleed
      bottom={130 + bottom}
      footer={(
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: bottom + 16, flexDirection: 'row', gap: 12 }}>
          <Stepper value={quantity} name={dish.name} min={1} onChange={setQuantity} style={[{ backgroundColor: color.card, borderRadius: 18, paddingHorizontal: 4 }, shadow]} />
          <Button title={`${inCart ? 'Update' : 'Add'} for ${birr(Number(dish.price) * quantity)}`} height={64} style={{ flex: 1, paddingHorizontal: 10 }} onPress={() => { cart.set(place, dish, quantity); router.back(); }} />
        </View>
      )}
    >
      <Photo image={dish.image} label={dish.name} style={{ height: 380 + top }} />
      <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
      <View style={styles.sheet}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <T as="title" style={{ flex: 1 }}>{dish.name}</T>
          <T as="section" style={{ fontSize: 26, lineHeight: 36 }}>{birr(dish.price)}</T>
        </View>
        <T style={{ color: color.muted, marginTop: 4 }}>{place.name}</T>
        {dish.description ? <T style={{ fontSize: 17, lineHeight: 25, marginTop: 14 }}>{dish.description}</T> : null}
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 14 }}>
          <Stars value={Math.round(Number(dish.rating))} size={19} />
          <T style={{ flex: 1 }}>{dish.rating_count ? `${Number(dish.rating).toFixed(1)} from ${plural(dish.rating_count, 'person', 'people')}` : 'Nobody has rated it yet'}</T>
        </Card>
      </View>
    </Screen>
  );
}
