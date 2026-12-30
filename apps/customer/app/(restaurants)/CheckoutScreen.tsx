import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banknote, ChevronRight, CreditCard, MapPin, TicketPercent, type LucideIcon } from '@shared/icons';
import { errorText } from '@shared/api';
import { newRequest } from '@shared/cartLines';
import { Skyline } from '@shared/art';
import { color, tone } from '@shared/theme';
import { birr } from '@shared/format';
import { clockText, isOpenAt, minutesOfDay, openingHours, partOfDay } from '@shared/time';
import { BackButton, Button, Card, Field, Notice, Photo, Screen, Stepper, Sun, T, Tile, styles } from '@shared/ui';
import { DEFAULT_MINUTES } from '../../components/RestaurantCard';
import { Totals } from '../../components/Totals';
import { getQuote, placeOrder, type Quote } from '../../lib/api';
import { choiceNames, priceOf, toOrderLines, useCart } from '../../lib/cart';
import { momentAt } from '../../lib/day';
import { usePlaces } from '../../lib/places';
import { useSession } from '@shared/session';

export default function CheckoutScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock } = useSession();
  const { place, lines, total, setQuantity, clear } = useCart();
  const { address } = usePlaces();
  const [note, setNote] = useState<string>();
  const [typed, setTyped] = useState('');
  const [code, setCode] = useState('');
  const [method, setMethod] = useState<'chapa' | 'cash'>('chapa');
  const [quote, setQuote] = useState<{ for: string; data?: Quote; error?: string }>();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(0);

  // The server says what it costs, again whenever the order changes
  const wanted = place ? JSON.stringify([place.restaurant_id, toOrderLines(lines), code, asked]) : '';
  useEffect(() => {
    if (!place || !lines.length) return;
    let current = true;
    const timer = setTimeout(() => {
      getQuote(place.restaurant_id, toOrderLines(lines), code || undefined).then(
        (data) => { if (current) setQuote({ for: wanted, data }); },
        (e) => { if (current) setQuote({ for: wanted, error: errorText(e, 'Could not work out the price. Please try again.') }); },
      );
    }, 250);
    return () => { current = false; clearTimeout(timer); };
    // `wanted` stands for the restaurant, the dishes and the code
  }, [wanted]);

  const price = quote?.for === wanted ? quote.data : undefined;
  const paying = method === 'cash' && price?.cash ? 'cash' : 'chapa';
  const riderNote = note ?? address?.note ?? '';
  // Names this order. Sent again after a lost answer it is the same order; anything changed makes another one.
  // A new price question (`asked`) is not a change: pressing again after a lost answer must stay the same order.
  const same = JSON.stringify([place?.restaurant_id, toOrderLines(lines), code, address?.address_id, riderNote, paying]);
  const requestId = useMemo(newRequest, [same]);

  if (!place || lines.length === 0) {
    return <Screen><BackButton /><Notice title="Nothing in your order yet" message="Pick a place to eat and add a dish." action="See what is open" onAction={() => router.replace('/HomeScreen')} /></Screen>;
  }
  const now = minutesOfDay(new Date());
  const arrival = now + (place.average_delivery_time || DEFAULT_MINUTES);
  const moment = momentAt(now);
  const closed = !isOpenAt(place.opening_hours, now);
  const opens = openingHours(place.opening_hours)?.from ?? 0;
  const problem = quote?.for === wanted ? quote.error : undefined;

  const order = async () => {
    if (!address) return router.push('/AddressesScreen');
    if (!price) return;
    setBusy(true);
    try {
      const { order_id: orderId, payment_method } = await placeOrder(place.restaurant_id, {
        items: toOrderLines(lines), requestId, deliveryAddress: address.address, addressId: address.address_id, note: riderNote.trim() || null,
        latitude: address.latitude, longitude: address.longitude, promoCode: price?.promo_error ? undefined : code || undefined, paymentMethod: paying, total: price.total_price,
      });
      // The order exists now. From here only its payment can be repeated, never the order.
      if (payment_method === 'cash') router.replace({ pathname: '/SuccessScreen', params: { orderId } });
      else router.replace({ pathname: '/PaymentScreen', params: { orderId } });
      clear();
    } catch (error) {
      Alert.alert('Your order was not sent', errorText(error, 'Please try again.'));
      setBusy(false);
      setAsked((n) => n + 1); // the price may have changed
    }
  };

  const pay = (value: 'chapa' | 'cash', icon: LucideIcon, title: string, text: string) => (
    <Pressable onPress={() => setMethod(value)} accessibilityRole="radio" accessibilityLabel={`${title}. ${text}`} accessibilityState={{ checked: paying === value }} style={[styles.row, { gap: 13, minHeight: 62 }]}>
      <Tile icon={icon} bg={tone.soon.bg} fg={tone.soon.fg} />
      <View style={{ flex: 1 }}><T as="strong">{title}</T><T as="small">{text}</T></View>
      {price?.cash && <View style={[styles.center, { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: paying === value ? color.ink : '#B99FB0' }]}>{paying === value && <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color.ink }} />}</View>}
    </Pressable>
  );

  return (
    <Screen
      bleed
      footer={(
        <View style={[styles.bottomBar, { paddingBottom: bottom + 20 }]}>
          {problem ? <T as="strong" accessibilityLiveRegion="polite" style={{ color: tone.bad.fg, marginBottom: 12 }}>{problem}</T>
            : price ? <View style={{ marginTop: -8, marginBottom: 6 }}><Totals food={price.food_price} discount={price.discount} fee={price.customer_fee} total={price.total_price} code={price.promo_error ? null : code} /></View>
              : <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 14 }]}><T as="strong">Total</T><ActivityIndicator color={color.plum} accessibilityLabel={`About ${birr(total)}`} /></View>}
          {closed ? <Button title={`Opens at ${clockText(opens, clock)}`} height={62} disabled onPress={order} />
            : !address ? <Button title="Add your address" icon={MapPin} height={62} onPress={order} />
              : <Button title={paying === 'cash' ? 'Order, pay in cash' : price ? `Pay ${birr(price.total_price)}` : 'Pay'} height={62} busy={busy} disabled={!price} onPress={order} />}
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
          {lines.map((l, i) => (
            <View key={l.key} style={[{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 10 }, i < lines.length - 1 && styles.divider]}>
              <Photo image={l.dish.image} style={{ width: 58, height: 58, borderRadius: 14 }} />
              <View style={{ flex: 1 }}>
                <T as="name" style={{ fontSize: 17 }}>{l.dish.name}</T>
                {l.choices.length > 0 && <T as="small">{choiceNames(l.dish, l.choices)}</T>}
                {l.note.trim() ? <T as="small">“{l.note.trim()}”</T> : null}
                <T style={{ color: color.muted }}>{birr(priceOf(l.dish, l.choices) * l.quantity)}</T>
              </View>
              <Stepper value={l.quantity} name={l.dish.name} onChange={(n) => setQuantity(l.key, n)} />
            </View>
          ))}
        </Card>
        <Card>
          <Pressable onPress={() => router.push('/AddressesScreen')} accessibilityRole="button" accessibilityLabel={address ? `Bring it to ${address.label}, ${address.address}. Change` : 'Add your address'} style={[styles.row, { gap: 13, minHeight: 48, marginBottom: address ? 14 : 0 }]}>
            <Tile icon={MapPin} />
            <View style={{ flex: 1 }}><T as="strong">{address ? address.label : 'Where should we bring it?'}</T><T as="small" numberOfLines={2}>{address?.address ?? 'Add your address'}</T></View>
            <ChevronRight size={19} color={color.muted} />
          </Pressable>
          {address && <Field label="Note for the rider" value={riderNote} onChangeText={setNote} placeholder="Blue gate, call when you are there" maxLength={300} style={{ marginBottom: 0 }} />}
        </Card>
        <Card>
          <Field label="Promo code" icon={TicketPercent} value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} maxLength={20} placeholder="If you have one" error={code && price?.promo_error ? price.promo_error : undefined} onSubmitEditing={() => setCode(typed.trim().toUpperCase())} style={{ marginBottom: typed.trim().toUpperCase() !== code ? 12 : 0 }} />
          {typed.trim().toUpperCase() !== code && <Button title={typed.trim() ? 'Use this code' : 'Remove the code'} kind="soft" height={48} onPress={() => setCode(typed.trim().toUpperCase())} />}
        </Card>
        <Card style={{ paddingVertical: 6, paddingHorizontal: 14 }}>
          {pay('chapa', CreditCard, 'Pay now with Chapa', 'Telebirr, bank or card')}
          {price?.cash && pay('cash', Banknote, 'Pay in cash', 'To the rider, at your door')}
        </Card>
      </View>
    </Screen>
  );
}
