import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CreditCard, MapPin } from '@shared/icons';
import { errorText } from '@shared/api';
import { Skyline } from '@shared/art';
import { color, tone } from '@shared/theme';
import { birr } from '@shared/format';
import { clockText, isOpenAt, minutesOfDay, openingHours, partOfDay } from '@shared/time';
import { BackButton, Button, Card, Field, Notice, Photo, Screen, Stepper, Sun, T, Tile, styles } from '@shared/ui';
import { DEFAULT_MINUTES } from '../../components/RestaurantCard';
import { placeOrder } from '../../lib/api';
import { useCart } from '../../lib/cart';
import { momentAt } from '../../lib/day';
import { useSession } from '../../lib/session';

export default function CheckoutScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { user, clock } = useSession();
  const { place, lines, total, set, clear } = useCart();
  const [address, setAddress] = useState(user?.address ?? '');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!place || lines.length === 0) {
    return <Screen><BackButton /><Notice title="Nothing in your order yet" message="Pick a place to eat and add a dish." action="See what is open" onAction={() => router.replace('/HomeScreen')} /></Screen>;
  }
  const now = minutesOfDay(new Date());
  const arrival = now + (place.average_delivery_time || DEFAULT_MINUTES);
  const moment = momentAt(now);
  const closed = !isOpenAt(place.opening_hours, now);
  const opens = openingHours(place.opening_hours)?.from ?? 0;

  const order = async () => {
    if (!address.trim()) return setMissing(true);
    setBusy(true);
    try {
      const orderId = await placeOrder(place.restaurant_id, lines.map((l) => ({ menu_item_id: l.dish.menu_item_id, quantity: l.quantity })), address.trim());
      // The order exists now. From here only its payment can be repeated, never the order.
      router.replace({ pathname: '/PaymentScreen', params: { orderId } });
      clear();
    } catch (error) {
      Alert.alert('Your order was not sent', errorText(error, 'Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Screen
      bleed
      footer={(
        <View style={[styles.bottomBar, { paddingBottom: bottom + 20 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <T as="strong" style={{ fontSize: 18 }}>Total</T><T as="title">{birr(total)}</T>
          </View>
          {closed
            ? <Button title={`Opens at ${clockText(opens, clock)}`} height={62} disabled onPress={order} />
            : <Button title={`Pay ${birr(total)}`} height={62} busy={busy} onPress={order} />}
        </View>
      )}
    >
      <View style={{ height: 236 + top, backgroundColor: moment.sky, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Skyline height={96} fill={moment.dark ? '#5B2A4F' : 'rgba(50,16,42,0.14)'} lit={moment.dark} />
        <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
        <T as="title" style={{ position: 'absolute', left: 20, top: top + 78, width: 205, fontSize: 30, lineHeight: 32, color: moment.dark ? color.card : color.ink }} numberOfLines={3}>{closed ? `${place.name} is closed until` : `${place.name} can bring it by`}</T>
        <Sun size={132} time={clockText(closed ? opens : arrival, clock)} label={partOfDay(closed ? opens : arrival, clock)} style={{ position: 'absolute', right: 20, top: top + 48 }} />
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: -26, gap: 12 }}>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
          {lines.map(({ dish, quantity }, i) => (
            <View key={dish.menu_item_id} style={[{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 10 }, i < lines.length - 1 && styles.divider]}>
              <Photo image={dish.image} style={{ width: 58, height: 58, borderRadius: 14 }} />
              <View style={{ flex: 1 }}><T as="name" style={{ fontSize: 17 }}>{dish.name}</T><T style={{ color: color.muted }}>{birr(Number(dish.price) * quantity)}</T></View>
              <Stepper value={quantity} name={dish.name} onChange={(n) => set(place, dish, n)} />
            </View>
          ))}
        </Card>
        <Card>
          <Field label="Bring it to" icon={MapPin} value={address} onChangeText={(value) => { setAddress(value); setMissing(false); }} placeholder="Street, house number, what to look for" error={missing ? 'Please say where to bring the food' : undefined} maxLength={500} multiline style={{ marginBottom: 0 }} />
        </Card>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14 }}>
          <Tile icon={CreditCard} bg={tone.soon.bg} fg={tone.soon.fg} />
          <View style={{ flex: 1 }}><T as="strong">Pay with Chapa</T><T as="small">Telebirr, bank or card</T></View>
        </Card>
      </View>
    </Screen>
  );
}
