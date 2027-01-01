import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { plural } from '@shared/format';
import { Search, X } from '@shared/icons';
import { font, useTheme } from '@shared/theme';
import { clockText, minutesOfDay } from '@shared/time';
import { BackButton, Loading, Notice, Photo, Rating, Screen, T, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { DEFAULT_MINUTES, takesOrders, useOpenRestaurant } from '../components/RestaurantCard';
import { DishCard } from '../components/DishCard';
import { categoriesOf, getCategories, getRestaurants, searchDishes } from '../lib/api';
import { usePlaces } from '../lib/places';
import { useSession } from '@shared/session';

const FILTERS = [['open', 'Open now'], ['liked', 'Favourites'], ['fast', 'Under 30 min'], ['loved', '4.5 and up']] as const;

export default function SearchScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const openRestaurant = useOpenRestaurant();
  const { clock } = useSession();
  const { category } = useLocalSearchParams<{ category?: string }>();
  const [query, setQuery] = useState(category ?? '');
  const { favorites } = usePlaces();
  const [on, setOn] = useState<Record<string, boolean>>({});
  const { data, error, reload } = useLoad(async () => {
    const [restaurants, categories] = await Promise.all([getRestaurants(), getCategories()]);
    return { restaurants, categories: categoriesOf(categories, restaurants) };
  });

  // Dishes are looked for on the server, a moment after the last letter
  const [dishes, setDishes] = useState<{ for: string; found?: Awaited<ReturnType<typeof searchDishes>> }>();
  const wish = query.trim();
  useEffect(() => {
    if (wish.length < 3) return undefined;
    let current = true;
    const timer = setTimeout(() => { searchDishes(wish).then((found) => { if (current) setDishes({ for: wish, found }); }, () => { if (current) setDishes({ for: wish }); }); }, 400);
    return () => { current = false; clearTimeout(timer); };
  }, [wish]);
  const matching = wish.length >= 3 && dishes?.for === wish ? dishes.found : undefined;

  const now = minutesOfDay(new Date());
  const words = query.trim().toLowerCase();
  const searching = Boolean(words) || Object.values(on).some(Boolean);
  const found = (data?.restaurants ?? []).filter((r) =>
    (!on.liked || favorites.includes(r.restaurant_id)) &&
    `${r.name} ${r.category ?? ''} ${r.location}`.toLowerCase().includes(words) &&
    (!on.open || takesOrders(r, now)) &&
    (!on.fast || (r.average_delivery_time || DEFAULT_MINUTES) < 30) &&
    (!on.loved || Number(r.rating) >= 4.5));

  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <BackButton />
        <View style={[styles.field, { flex: 1 }]}>
          <Search size={21} color={color.muted} />
          <TextInput autoFocus={!category} value={query} onChangeText={setQuery} accessibilityLabel="Search" placeholder="Spicy chicken under 300 birr" placeholderTextColor={color.muted} returnKeyType="search" style={{ flex: 1, fontFamily: font.regular, fontSize: 17, color: color.text, paddingVertical: 0 }} />
          {query ? <Pressable onPress={() => setQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear"><X size={20} color={color.muted} /></Pressable> : null}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -20, marginVertical: 14 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        {FILTERS.map(([key, title]) => (
          <Pressable key={key} onPress={() => setOn({ ...on, [key]: !on[key] })} accessibilityRole="button" accessibilityState={{ selected: Boolean(on[key]) }} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', borderWidth: 1, borderColor: on[key] ? color.strong : color.borderStrong, backgroundColor: on[key] ? color.strong : color.surface }}>
            <T as="strong" style={on[key] && { color: color.onStrong }}>{title}</T>
          </Pressable>
        ))}
      </ScrollView>

      {!data && !error && <Loading rows={4} />}
      {!data && error && <Notice title="Could not load restaurants" message={error} action="Try again" onAction={reload} />}

      {data && !searching && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {data.categories.map((c) => {
            const count = data.restaurants.filter((r) => r.category === c.name).length;
            return (
              <Pressable key={c.category_id} onPress={() => setQuery(c.name)} accessibilityRole="button" accessibilityLabel={`${c.name}, ${plural(count, 'place')}`} style={({ pressed }) => [styles.card, { width: '48%', flexGrow: 1, padding: 0, overflow: 'hidden', opacity: pressed ? 0.85 : 1 }]}>
                <Photo image={c.image} style={{ height: 104 }} />
                <View style={{ padding: 12 }}><T as="name" numberOfLines={1}>{c.name}</T><T as="small">{plural(count, 'place')}</T></View>
              </Pressable>
            );
          })}
        </View>
      )}

      {data && searching && (
        found.length === 0 && !matching?.dishes.length
          ? (wish.length >= 3 && dishes?.for !== wish ? <Loading rows={3} /> : <Notice title={matching?.wants.foreign_money ? 'Prices here are in birr' : 'Nothing found'} message={matching?.wants.foreign_money ? 'Write how much you want to spend in birr, such as: pizza under 500 birr.' : 'Try another word, a higher price or fewer filters.'} action="See everything" onAction={() => { setQuery(''); setOn({}); }} />)
          : (
            <View style={{ gap: 12 }}>
              {matching && matching.dishes.length > 0 && (
                <>
                  <T as="section">{plural(matching.total, 'dish', 'dishes')}</T>
                  {!matching.exact && <T as="small">Nothing fits exactly, but these come close.</T>}
                  {matching.wants.tastes.some((t) => ['fasting', 'vegetarian'].includes(t)) && <T as="small">Found by name and description. If it must be strict, ask the restaurant.</T>}
                  {matching.dishes.slice(0, 12).map((d) => <DishCard key={d.menu_item_id} dish={d} />)}
                </>
              )}
              {found.length > 0 && matching && matching.dishes.length > 0 && <T as="section" style={{ marginTop: 14 }}>Restaurants</T>}
              {found.map((r) => (
                <Pressable key={r.restaurant_id} onPress={() => openRestaurant(r)} accessibilityRole="button" style={({ pressed }) => [styles.card, { flexDirection: 'row', gap: 14, padding: 12, alignItems: 'center', opacity: pressed ? 0.8 : 1 }]}>
                  <Photo image={r.image ?? r.logo} style={{ width: 76, height: 76, borderRadius: 12 }} />
                  <View style={{ flex: 1 }}>
                    <T as="name">{r.name}</T>
                    <T as="small" numberOfLines={1}>{[r.category, r.location].filter(Boolean).join(', ')}</T>
                    <View style={{ marginTop: 5 }}><Rating value={r.rating} count={r.rating_count} /></View>
                  </View>
                  <TimePlate size={64} time={clockText(now + (r.average_delivery_time || DEFAULT_MINUTES), clock)} label="at yours" />
                </Pressable>
              ))}
            </View>
          )
      )}
      {!searching && data?.categories.length === 0 && <Notice title="Search by name" message="Type the name of a restaurant or a dish." action="Go back" onAction={() => router.back()} />}
    </Screen>
  );
}
