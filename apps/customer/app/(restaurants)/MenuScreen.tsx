import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bike, Clock3, Heart, Phone, Plus, ShoppingBag } from '@shared/icons';
import { useTheme } from '@shared/theme';
import { birr } from '@shared/format';
import { clockText, dayText, isOpenAt, minutesOfDay, openingHours } from '@shared/time';
import { Avatar, BackButton, Button, Card, Loading, Notice, Photo, Rating, Screen, Stars, Stepper, T, Tag, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { DEFAULT_MINUTES } from '../../components/RestaurantCard';
import { getMenu, getRestaurants, getReviews } from '../../lib/api';
import { useCart } from '../../lib/cart';
import { usePlaces } from '../../lib/places';
import { useSession } from '@shared/session';

const OTHER = 'Other';

export default function MenuScreen() {
  const { color, lift, text, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const id = Number(useLocalSearchParams<{ restaurantId: string }>().restaurantId);
  const { clock } = useSession();
  const cart = useCart();
  const { favorites, like } = usePlaces();
  const [section, setSection] = useState<string>();
  const { data, error, reload } = useLoad(async () => {
    const [restaurants, menu, reviews] = await Promise.all([getRestaurants(), getMenu(id), getReviews(id)]);
    return { place: restaurants.find((r) => r.restaurant_id === id), menu, reviews };
  });

  if (!data) {
    return <Screen><BackButton style={{ marginBottom: 20 }} />{error ? <Notice title="Could not load the menu" message={error} action="Try again" onAction={reload} /> : <Loading rows={5} />}</Screen>;
  }
  const { place, menu, reviews } = data;
  if (!place) return <Screen><BackButton /><Notice title="This restaurant has closed" message="It no longer takes orders here." action="See other restaurants" onAction={() => router.replace('/HomeScreen')} /></Screen>;

  const now = minutesOfDay(new Date());
  const minutes = place.average_delivery_time || DEFAULT_MINUTES;
  const hours = openingHours(place.opening_hours);
  const paused = place.paused;
  const inHours = isOpenAt(place.opening_hours, now);
  const open = inHours && !paused;
  const liked = favorites.includes(id);
  const sections = [...new Set(menu.map((d) => d.category || OTHER))];
  const current = section && sections.includes(section) ? section : sections[0];
  const dishes = menu.filter((d) => (d.category || OTHER) === current);
  const here = cart.place?.restaurant_id === id;
  const hoursText = !hours ? 'Call for hours' : inHours ? `Open until ${clockText(hours.to, clock)}` : `Opens at ${clockText(hours.from, clock)}`;

  return (
    <Screen
      bleed
      photo
      bottom={here && cart.count ? 120 + bottom : 28 + bottom}
      footer={here && cart.count > 0 && (
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: bottom + 14 }}>
          <Button title={`See your order, ${cart.count}`} icon={ShoppingBag} right={birr(cart.total)} height={60} onPress={() => router.push('/CheckoutScreen')} style={lift} />
        </View>
      )}
    >
      <Photo image={place.image ?? place.logo} label={place.name} style={{ height: 236 + top }} />
      <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
      <Pressable onPress={() => like(id, !liked)} accessibilityRole="button" accessibilityLabel={liked ? `Remove ${place.name} from your favourites` : `Add ${place.name} to your favourites`} accessibilityState={{ selected: liked }} style={[styles.iconButton, { position: 'absolute', right: 16, top: top + 10 }]}><Heart size={24} color={liked ? tone.bad.fg : color.text} fill={liked ? tone.bad.fg : 'none'} strokeWidth={2.2} /></Pressable>
      <View style={styles.sheet}>
        <View style={[styles.row, { gap: 14, alignItems: 'flex-start' }]}>
          <View style={{ flex: 1, gap: 6 }}>
            <T as="title">{place.name}</T>
            <View style={[styles.row, { gap: 8 }]}>
              <Rating value={place.rating} count={place.rating_count} />
              <T as="small" numberOfLines={1} style={{ flex: 1 }}>{place.rating_count ? `(${place.rating_count})  ` : ''}{[place.category, place.location].filter(Boolean).join(', ')}</T>
            </View>
          </View>
          <TimePlate size={92} time={paused && inHours ? 'Busy' : clockText(open ? now + minutes : hours?.from ?? now, clock)} label={open ? 'at yours' : paused && inHours ? 'try later' : 'opens'} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {open
            ? <Tag kind="good" icon={Clock3} title={hoursText} />
            : <Tag kind="soon" icon={Clock3} title={paused && inHours ? 'Too busy for new orders right now' : hours ? `Closed now, opens at ${clockText(hours.from, clock)}` : 'Closed now'} />}
          <Tag kind="quiet" icon={Bike} title={`Usually ${minutes} min`} />
        </View>
        {place.phone_number && (
          <Pressable onPress={() => Linking.openURL(`tel:${place.phone_number}`)} accessibilityRole="link" style={[styles.row, { gap: 8, minHeight: 48, alignSelf: 'flex-start' }]}>
            <Phone size={18} color={color.primary} /><T as="strong" style={{ color: color.primary, textDecorationLine: 'underline' }}>Call {place.phone_number}</T>
          </Pressable>
        )}

        {sections.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 10 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
            {sections.map((s) => (
              <Pressable key={s} onPress={() => setSection(s)} accessibilityRole="tab" accessibilityState={{ selected: s === current }} style={{ height: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', borderWidth: 1, borderColor: s === current ? color.strong : color.borderStrong, backgroundColor: s === current ? color.strong : color.surface }}>
                <T as="strong" style={s === current && { color: color.onStrong }}>{s}</T>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={{ gap: 12, marginTop: 16 }}>
          {menu.length === 0 && <Notice title="No dishes right now" message="Everything is sold out. Please come back later." />}
          {dishes.map((d) => {
            const quantity = here ? cart.quantityOf(d.menu_item_id) : 0;
            const plain = here ? cart.lines.find((l) => l.dish.menu_item_id === d.menu_item_id && !l.choices.length && !l.note) : undefined;
            const openDish = () => router.push({ pathname: '/FoodDetailScreen', params: { restaurantId: id, dishId: d.menu_item_id } });
            return (
              <Card key={d.menu_item_id} style={{ flexDirection: 'row', gap: 14, padding: 10 }}>
                <Pressable onPress={openDish} accessibilityRole="button" accessibilityLabel={`${d.name}, see details`}><Photo image={d.image} style={{ width: 104, height: 112, borderRadius: 12 }} /></Pressable>
                <View style={{ flex: 1, paddingTop: 3 }}>
                  <T as="name" onPress={openDish}>{d.name}</T>
                  <T as="small" numberOfLines={2}>{d.description}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                    <View><T as="name">{birr(d.price)}</T>{quantity > 0 && !plain && <T as="small">{quantity} in your order</T>}</View>
                    {plain && plain.quantity === quantity
                      ? <Stepper value={quantity} name={d.name} onChange={(n) => cart.setQuantity(plain.key, n)} />
                      : <Pressable onPress={() => (d.options.length ? openDish() : cart.add(place, { dish: d, choices: [], note: '', quantity: 1 }))} accessibilityRole="button" accessibilityLabel={`Add ${d.name}`} style={[styles.center, { width: 44, height: 44, borderRadius: 12, backgroundColor: color.strong }]}><Plus size={21} color={color.onStrong} strokeWidth={2.6} /></Pressable>}
                  </View>
                </View>
              </Card>
            );
          })}
        </View>

        {reviews.length > 0 && (
          <>
            <T as="section" style={{ marginTop: 28, marginBottom: 12 }}>What people say</T>
            <View style={{ gap: 12 }}>
              {reviews.slice(0, 5).map((r) => (
                <Card key={r.review_id}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar name={r.customer_name} size={42} dark={false} />
                    <View style={{ flex: 1 }}><T as="strong">{r.customer_name}</T><Stars value={r.rating} size={16} /></View>
                    <T as="small">{dayText(r.created_at)}</T>
                  </View>
                  {r.review_text ? <T style={[text.body, { marginTop: 10, fontSize: 17 }]}>{r.review_text}</T> : null}
                  {r.food_name ? <T as="small" style={{ marginTop: 4 }}>{r.food_name}</T> : null}
                </Card>
              ))}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}
