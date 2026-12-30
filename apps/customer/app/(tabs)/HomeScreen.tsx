import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Search, ShoppingBag, MessageCircleQuestion } from '@shared/icons';
import { color, lift, shadow, text } from '@shared/theme';
import { birr } from '@shared/format';
import { clockText, isOpenAt, minutesOfDay, openingHours, partOfDay } from '@shared/time';
import { Button, Card, Loading, Notice, Photo, Screen, Sun, T, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { DaySlider } from '../../components/DaySlider';
import { DEFAULT_MINUTES, RestaurantCard, takesOrders, useOpenRestaurant } from '../../components/RestaurantCard';
import { DishCard } from '../../components/DishCard';
import { categoriesOf, getCategories, getRestaurants, getSuggestions } from '../../lib/api';
import { useCart } from '../../lib/cart';
import { momentAt } from '../../lib/day';
import { usePlaces } from '../../lib/places';
import { useSession } from '@shared/session';

const SKY = 430;

export default function HomeScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { clock } = useSession();
  const { address, favorites } = usePlaces();
  const openRestaurant = useOpenRestaurant();
  const cart = useCart();
  const [picked, setPicked] = useState<number | null>(null); // null: now
  const { data, error, refreshing, refresh } = useLoad(async () => {
    const [restaurants, categories] = await Promise.all([getRestaurants(), getCategories()]);
    return { restaurants, categories: categoriesOf(categories, restaurants), now: minutesOfDay(new Date()) };
  }, { every: 60000 });

  const { data: suggested } = useLoad(getSuggestions); // the page works without them

  const now = data?.now ?? minutesOfDay(new Date());
  const at = picked ?? now;
  const moment = momentAt(at);
  const open = useMemo(() => (data?.restaurants ?? []).filter((r) => (picked === null ? takesOrders(r, at) : isOpenAt(r.opening_hours, at))), [data, at, picked]);
  // Before opening time, show who starts next instead of an empty page
  const later = useMemo(() => (open.length ? [] : (data?.restaurants ?? []).filter((r) => !r.paused)
    .map((r) => ({ r, from: openingHours(r.opening_hours)?.from ?? 0 }))
    .sort((a, b) => Number(a.from < at) - Number(b.from < at) || a.from - b.from)), [data, open, at]);
  // The soonest any open restaurant can be at the door
  const soonest = open.length ? Math.min(...open.map((r) => r.average_delivery_time || DEFAULT_MINUTES)) : null;
  const shown = picked === null && soonest !== null ? now + soonest : at;
  const liked = favorites.flatMap((id) => data?.restaurants.find((r) => r.restaurant_id === id) ?? []);
  const ink = moment.dark ? color.card : color.ink;
  const heading = picked !== null ? `${moment.meal} at` : soonest === null ? 'Kitchens open soon' : moment.dark ? 'Still open, at your door by' : `${moment.meal}, at your door by`;
  const arrival = (minutes: number | null) => (picked === null
    ? { time: clockText(now + (minutes || DEFAULT_MINUTES), clock), label: 'at yours' }
    : { time: String(minutes || DEFAULT_MINUTES), label: 'min' });

  const scaleLabel = (m: number) => {
    if (clock === 'ethiopian') return clockText(m, clock);
    return { 360: '6 AM', 720: 'Noon', 1080: '6 PM', 1440: 'Midnight' }[m];
  };

  return (
    <Screen
      bleed
      refreshing={refreshing}
      onRefresh={refresh}
      footer={cart.count > 0 && (
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 16 }}>
          <Button title={`Your order, ${cart.count}`} icon={ShoppingBag} right={birr(cart.total)} height={62} onPress={() => router.push('/CheckoutScreen')} style={lift} />
        </View>
      )}
      bottom={cart.count ? 110 : 28}
    >
      <View style={{ height: SKY + top, backgroundColor: moment.sky, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' }}>
        <Image source={moment.plate} accessibilityLabel={moment.alt} resizeMode="contain" style={{ position: 'absolute', width: 430, height: 430, alignSelf: 'center', top: top + 214 }} />
        <View style={{ paddingTop: top + 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => router.push('/AddressesScreen')} accessibilityRole="button" accessibilityLabel={`Deliver to ${address ? `${address.label}, ${address.address}` : 'no address yet'}. Change`} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, alignSelf: 'flex-start', maxWidth: '85%' }}>
            <MapPin size={20} color={ink} />
            <T as="strong" numberOfLines={1} style={{ color: ink, fontSize: 17 }}>{address ? `${address.label}, ${address.address}` : 'Add your address'}</T>
          </Pressable>
          <T as="hero" style={{ color: ink, width: 230, marginTop: 6 }}>{heading}</T>
        </View>
        <Sun size={120} time={clockText(shown, clock)} label={partOfDay(shown, clock)} style={{ position: 'absolute', right: 20, top: top + 84 }} />
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        <Card style={{ marginTop: -50 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T as="strong">{picked === null ? `Now, ${clockText(now, clock)}` : `${clockText(at, clock)} ${partOfDay(at, clock)}`}</T>
            {picked === null
              ? <T as="small">Drag to look ahead</T>
              : <Pressable onPress={() => setPicked(null)} hitSlop={14} accessibilityRole="button"><T as="strong" style={{ color: color.plum }}>Back to now</T></Pressable>}
          </View>
          <DaySlider value={at} text={`${clockText(at, clock)} ${partOfDay(at, clock)}`} onChange={setPicked} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[360, 720, 1080, 1440].map((m) => <T key={m} as="small" style={{ fontSize: 14 }}>{scaleLabel(m)}</T>)}
          </View>
        </Card>

        <Pressable onPress={() => router.push('/SearchScreen')} accessibilityRole="search" accessibilityLabel="Search for a dish or a restaurant" style={[{ flexDirection: 'row', alignItems: 'center', gap: 11, height: 56, paddingHorizontal: 18, borderRadius: 18, backgroundColor: color.card, marginTop: 16 }, shadow]}>
          <Search size={22} color={color.plum} />
          <T style={{ color: color.muted, fontSize: 17 }}>Shiro for less than 250 birr</T>
        </Pressable>
        <Pressable onPress={() => router.push('/AssistantScreen')} accessibilityRole="button" style={({ pressed }) => [styles.row, { gap: 13, marginTop: 12, padding: 14, borderRadius: 22, backgroundColor: color.ink, opacity: pressed ? 0.85 : 1 }]}>
          <View style={[styles.center, { width: 44, height: 44, borderRadius: 22, backgroundColor: color.sun }]}><MessageCircleQuestion size={24} color={color.ink} /></View>
          <View style={{ flex: 1 }}><T as="name" style={{ color: color.card }}>No idea what to eat?</T><T style={{ color: color.onInk }}>Ask, and get dishes of today</T></View>
        </Pressable>

        {!data && !error && <View style={{ marginTop: 26 }}><Loading /></View>}
        {!data && error && <Notice title="Could not load restaurants" message={error} action="Try again" onAction={refresh} />}

        {data && data.categories.length > 0 && (
          <>
            <T as="section" style={{ marginTop: 26, marginBottom: 12 }}>What sounds good?</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
              {data.categories.map((c) => (
                <Pressable key={c.category_id} onPress={() => router.push({ pathname: '/SearchScreen', params: { category: c.name } })} accessibilityRole="button" accessibilityLabel={c.name} style={{ width: 88, alignItems: 'center' }}>
                  <Photo image={c.image} style={{ width: 88, height: 88, borderRadius: 26 }} />
                  <T as="strong" numberOfLines={1} style={[text.strong, { fontSize: 15, marginTop: 7 }]}>{c.name}</T>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        {picked === null && suggested && suggested.dishes.length > 0 && (
          <>
            <T as="section" style={{ marginTop: 26, marginBottom: 12 }}>{suggested.personal ? 'For you' : 'Popular right now'}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingBottom: 6 }}>
              {suggested.dishes.slice(0, 8).map((d) => <DishCard key={d.menu_item_id} dish={d} width={196} />)}
            </ScrollView>
          </>
        )}

        {liked.length > 0 && (
          <>
            <T as="section" style={{ marginTop: 26, marginBottom: 12 }}>Your favourites</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
              {liked.map((r) => (
                <Pressable key={r.restaurant_id} onPress={() => openRestaurant(r)} accessibilityRole="button" accessibilityLabel={r.name} style={{ width: 150 }}>
                  <Photo image={r.image ?? r.logo} style={{ width: 150, height: 104, borderRadius: 22 }} />
                  <T as="strong" numberOfLines={1} style={{ marginTop: 7 }}>{r.name}</T>
                  <T as="small" numberOfLines={1}>{takesOrders(r, now) ? `by ${clockText(now + (r.average_delivery_time || DEFAULT_MINUTES), clock)}` : 'Closed now'}</T>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        {data && (
          <>
            <T as="section" style={{ marginTop: 26, marginBottom: 12 }}>{open.length === 0 ? 'Opening next' : picked === null ? 'Open now' : `Open at ${clockText(at, clock)}`}</T>
            {data.restaurants.length === 0 && <Notice title="No restaurants yet" message="They will show up here as soon as they join." />}
            <View style={{ gap: 14 }}>{later.map(({ r, from }) => <RestaurantCard key={r.restaurant_id} restaurant={r} time={clockText(from, clock)} label="opens" />)}</View>
            {open[0] && <RestaurantCard restaurant={open[0]} {...arrival(open[0].average_delivery_time)} />}
            {Array.from({ length: Math.ceil((open.length - 1) / 2) }, (_, i) => open.slice(1 + i * 2, 3 + i * 2)).map((pair) => (
              <View key={pair[0].restaurant_id} style={{ flexDirection: 'row', gap: 14, marginTop: 14 }}>
                {pair.map((r) => <RestaurantCard key={r.restaurant_id} small restaurant={r} {...arrival(r.average_delivery_time)} />)}
                {pair.length === 1 && <View style={{ flex: 1 }} />}
              </View>
            ))}
          </>
        )}
      </View>
    </Screen>
  );
}
