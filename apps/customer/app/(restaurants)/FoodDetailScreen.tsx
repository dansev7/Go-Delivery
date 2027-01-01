import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from '@shared/icons';
import { useTheme } from '@shared/theme';
import { birr, plural } from '@shared/format';
import { BackButton, Button, Card, Field, Loading, Notice, Photo, Screen, Stars, Stepper, T, Tag, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { missingGroups, pressChoice, type OptionGroup } from '@shared/cartLines';
import { getMenu, getRestaurants } from '../../lib/api';
import { priceOf, useCart } from '../../lib/cart';

/** One group of options: a single choice, or several up to a limit */
function Options({ group, chosen, onChange, missing }: { group: OptionGroup; chosen: string[]; onChange: (choices: string[]) => void; missing: boolean }) {
  const { color } = useTheme();
  const styles = useStyles();
  const mine = group.choices.filter((c) => chosen.includes(c.id)).map((c) => c.id);
  const single = group.max === 1;
  const press = (id: string) => onChange(pressChoice(group, chosen, id));
  return (
    <Card style={{ marginTop: 14, paddingVertical: 8 }}>
      <View style={[styles.row, { justifyContent: 'space-between', gap: 10, minHeight: 44 }]}>
        <T as="name" style={{ flex: 1 }}>{group.name}</T>
        {missing ? <Tag title="Choose one" kind="bad" /> : <T as="small">{group.required ? 'Choose one' : single ? 'If you like' : `Up to ${group.max}`}</T>}
      </View>
      {group.choices.map((c) => {
        const on = mine.includes(c.id);
        const off = !c.available || (!on && !single && mine.length >= group.max);
        return (
          <Pressable key={c.id} onPress={() => press(c.id)} disabled={off} accessibilityRole={single ? 'radio' : 'checkbox'} accessibilityLabel={`${c.name}${c.price ? `, ${birr(c.price)} more` : ''}${c.available ? '' : ', sold out'}`} accessibilityState={{ checked: on, disabled: off }} style={[styles.row, { gap: 13, minHeight: 50, opacity: off ? 0.45 : 1 }]}>
            <View style={[styles.center, { width: 26, height: 26, borderRadius: single ? 13 : 8, borderWidth: 2, borderColor: on ? color.strong : color.borderStrong, backgroundColor: on ? color.strong : color.surface }]}>{on && <Check size={16} color={color.onStrong} strokeWidth={3} />}</View>
            <T style={{ flex: 1, fontSize: 17 }}>{c.name}</T>
            <T style={{ color: color.muted }}>{!c.available ? 'Sold out' : c.price ? `+${birr(c.price)}` : ''}</T>
          </Pressable>
        );
      })}
    </Card>
  );
}

export default function FoodDetailScreen() {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ restaurantId: string; dishId: string }>();
  const [restaurantId, dishId] = [Number(params.restaurantId), Number(params.dishId)];
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [choices, setChoices] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const { data, error, reload } = useLoad(async () => {
    const [restaurants, menu] = await Promise.all([getRestaurants(), getMenu(restaurantId)]);
    return { place: restaurants.find((r) => r.restaurant_id === restaurantId), dish: menu.find((d) => d.menu_item_id === dishId) };
  });

  if (!data) return <Screen><BackButton style={{ marginBottom: 20 }} />{error ? <Notice title="Could not load this dish" message={error} action="Try again" onAction={reload} /> : <Loading />}</Screen>;
  const { place, dish } = data;
  if (!place || !dish) return <Screen><BackButton /><Notice title="Sold out" message="This dish is not on the menu right now." action="Back to the menu" onAction={() => router.back()} /></Screen>;

  const missing = (g: OptionGroup) => missingGroups(dish, choices).includes(g);
  const inOrder = cart.place?.restaurant_id === restaurantId ? cart.quantityOf(dishId) : 0;
  const add = () => {
    setTried(true);
    if (dish.options.some(missing)) return;
    cart.add(place, { dish, choices, note, quantity });
    router.back();
  };
  return (
    <Screen
      bleed
      photo
      bottom={130 + bottom}
      footer={(
        <View style={[styles.bottomBar, { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, paddingBottom: bottom + 12, gap: 8 }]}>
          {tried && dish.options.some(missing) && <View style={[{ alignSelf: 'center', backgroundColor: tone.bad.bg, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 }]}><T as="strong" accessibilityLiveRegion="polite" style={{ color: tone.bad.fg }}>{`Please choose: ${dish.options.filter(missing).map((g) => g.name).join(', ')}`}</T></View>}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Stepper value={quantity} name={dish.name} min={1} onChange={setQuantity} style={{ backgroundColor: color.surface, borderWidth: 1, borderColor: color.borderStrong, paddingHorizontal: 4 }} />
            <Button title={`Add for ${birr(priceOf(dish, choices) * quantity)}`} height={60} style={{ flex: 1, paddingHorizontal: 10 }} onPress={add} />
          </View>
        </View>
      )}
    >
      <Photo image={dish.image} label={dish.name} style={{ height: 300 + top }} />
      <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
      <View style={styles.sheet}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <T as="title" style={{ flex: 1 }}>{dish.name}</T>
          <T as="section" style={{ fontSize: 26, lineHeight: 36 }}>{birr(dish.price)}</T>
        </View>
        <T style={{ color: color.muted, marginTop: 4 }}>{place.name}{inOrder > 0 ? `, ${inOrder} in your order` : ''}</T>
        {dish.description ? <T style={{ fontSize: 17, lineHeight: 25, marginTop: 14 }}>{dish.description}</T> : null}
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 14 }}>
          <Stars value={Math.round(Number(dish.rating))} size={19} />
          <T style={{ flex: 1 }}>{dish.rating_count ? `${Number(dish.rating).toFixed(1)} from ${plural(dish.rating_count, 'person', 'people')}` : 'Nobody has rated it yet'}</T>
        </Card>
        {dish.options.map((g) => <Options key={g.id} group={g} chosen={choices} onChange={setChoices} missing={tried && missing(g)} />)}
        <Field label="Anything for the kitchen?" value={note} onChangeText={setNote} placeholder="No onions, please" maxLength={200} style={{ marginTop: 20 }} />
      </View>
    </Screen>
  );
}
