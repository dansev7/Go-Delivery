import { useEffect, useRef, useState } from 'react';
import { Banknote, CreditCard, MapPin, Plus } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { errorText } from '@shared/api';
import { useVisitor } from '@shared/session';
import { Button, Card, Empty, Field, TimePlate, useToast } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr } from '../../../../packages/mobile/format';
import { newRequest, toOrderLines } from '../../../../packages/mobile/cartLines';
import { useCart } from '../lib/cart';
import { getAddresses, getPlace, getQuote, placeOrder, startPayment, type Quote } from '../lib/data';
import { arrival, stateText, takesOrders } from '../lib/when';
import { AddressDialog } from '../parts/AddressDialog';
import { useTitle } from '../parts/Layout';
import { Sum } from '../parts/Sum';
import { CartLines } from './PlacePage';

// Kept with the page, so loading it again after a lost answer does not order twice either
const ATTEMPT = 'attempt';
const readAttempt = (): { of: string; id: string } => { try { return JSON.parse(sessionStorage.getItem(ATTEMPT) ?? '') as { of: string; id: string }; } catch { return { of: '', id: '' }; } };
const keepAttempt = (a: { of: string; id: string }) => sessionStorage.setItem(ATTEMPT, JSON.stringify(a));

export default function CheckoutPage() {
  useTitle('Your order');
  const { user, ready } = useVisitor();
  const { place: saved, lines, clear } = useCart();
  // Opening times may have changed since the dish was added
  const { data: fresh } = useLoad(async () => (saved ? getPlace(saved.restaurant_id) : null), saved?.restaurant_id ?? 0, 60000);
  const place = saved && fresh ? { ...saved, ...fresh } : saved;
  const go = useNavigate();
  const toast = useToast();
  const { data: addresses, reload } = useLoad(async () => (user ? getAddresses() : []), user?.user_id ?? 0);
  const [chosen, setChosen] = useState<number>();
  const [adding, setAdding] = useState(false);
  const [typed, setTyped] = useState('');
  const [code, setCode] = useState('');
  const [method, setMethod] = useState<'chapa' | 'cash'>('chapa');
  const [note, setNote] = useState<string>();
  const [quote, setQuote] = useState<{ for: string; data?: Quote; error?: string }>();
  const [asked, setAsked] = useState(0);
  const [busy, setBusy] = useState(false);

  // The server says what it costs, again whenever something changes
  const wanted = place && user ? JSON.stringify([place.restaurant_id, toOrderLines(lines), code, asked]) : '';
  useEffect(() => {
    if (!wanted) return;
    const [id, items, promo] = JSON.parse(wanted) as [number, ReturnType<typeof toOrderLines>, string];
    if (!items.length) return;
    let current = true;
    const timer = setTimeout(() => {
      getQuote(id, items, promo || undefined).then((data) => { if (current) setQuote({ for: wanted, data }); }, (e) => { if (current) setQuote({ for: wanted, error: errorText(e) }); });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [wanted]);
  const price = quote?.for === wanted ? quote.data : undefined;
  const problem = quote?.for === wanted ? quote.error : undefined;
  const address = addresses?.find((a) => a.address_id === chosen) ?? addresses?.[0];
  const riderNote = note ?? address?.note ?? '';
  const paying = method === 'cash' && price?.cash ? 'cash' : 'chapa';
  // Names this order. Sent again after a lost answer it is the same order; anything changed makes another one.
  const attempt = useRef(readAttempt());

  if (!ready) return null;
  if (!place || !lines.length) return <div className="wide page"><Empty title="Nothing in your order yet" text="Pick a restaurant and add a dish."><Link className="button" to="/food">See what is open</Link></Empty></div>;
  if (!user) return <Navigate to="/sign-in?to=/checkout" replace />;
  const open = takesOrders(place);
  const at = arrival(place.average_delivery_time);

  const order = async () => {
    if (!address || !price) return;
    setBusy(true);
    let id: number | undefined;
    // Not `asked`: pressing again after a lost answer must stay the same order
    const same = JSON.stringify([place.restaurant_id, toOrderLines(lines), code, address.address_id, riderNote, paying]);
    if (attempt.current.of !== same) attempt.current = { of: same, id: newRequest() };
    keepAttempt(attempt.current);
    try {
      const placed = await placeOrder(place.restaurant_id, {
        items: toOrderLines(lines), requestId: attempt.current.id, deliveryAddress: address.address, addressId: address.address_id, note: riderNote.trim() || null, latitude: address.latitude, longitude: address.longitude,
        promoCode: price.promo_error ? undefined : code || undefined, paymentMethod: paying, total: price.total_price,
      });
      id = placed.order_id;
      sessionStorage.removeItem(ATTEMPT); // the same dishes tomorrow are a new order
      if (placed.payment_method === 'chapa') {
        const { checkout_url } = await startPayment(id);
        clear();
        if (checkout_url) return window.location.assign(checkout_url);
      }
      clear();
      go(`/orders/${id}`, { replace: true });
    } catch (e) {
      if (id) { clear(); go(`/orders/${id}`, { replace: true }); } // the order exists: from here only paying can be repeated
      else { setAsked((n) => n + 1); setBusy(false); }
      toast(errorText(e), true);
    }
  };
  return (
    <div className="wide page">
      <div className="row" style={{ marginBottom: 26 }}><div className="grow"><h1 style={{ fontSize: 'clamp(30px, 4vw, 46px)' }}>{open ? `${place.name} can bring it by ${at.time}` : `${place.name} is closed`}</h1>{!open && <p className="lead">{stateText(place)}</p>}</div>{open && <TimePlate size={120} time={at.time} label={at.part} />}</div>
      <div className="with-order">
        <div className="stack">
          <Card title="Bring it to" side={<Button kind="soft" icon={Plus} onClick={() => setAdding(true)}>Add an address</Button>}>
            {addresses?.length === 0 && <p>Add the place where you want your food.</p>}
            <div role="radiogroup" aria-label="Address" className="stack" style={{ gap: 10 }}>{addresses?.map((a) => <button key={a.address_id} type="button" role="radio" aria-checked={a === address} className="option" onClick={() => { setChosen(a.address_id); setNote(undefined); }}><MapPin size={21} aria-hidden /><span><b>{a.label}</b><br /><small>{a.address}</small></span></button>)}</div>
            {address && <div style={{ marginTop: 16 }}><Field label="Note for the rider"><input maxLength={300} value={riderNote} onChange={(e) => setNote(e.target.value)} placeholder="Blue gate, call when you are there" /></Field></div>}
          </Card>
          <Card title="Pay">
            <div role="radiogroup" aria-label="Way to pay" className="stack" style={{ gap: 10 }}>
              <button type="button" role="radio" aria-checked={paying === 'chapa'} className="option" onClick={() => setMethod('chapa')}><CreditCard size={21} aria-hidden /><span><b>Now, with Chapa</b><br /><small>Telebirr, bank or card, on Chapa’s own page</small></span></button>
              {price?.cash && <button type="button" role="radio" aria-checked={paying === 'cash'} className="option" onClick={() => setMethod('cash')}><Banknote size={21} aria-hidden /><span><b>In cash</b><br /><small>To the rider, at your door</small></span></button>}
            </div>
            <form className="row" style={{ marginTop: 18, alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); setCode(typed.trim().toUpperCase()); }}><div className="grow"><Field label="Promo code"><input value={typed} maxLength={20} autoCapitalize="characters" onChange={(e) => setTyped(e.target.value)} placeholder="If you have one" /></Field></div><Button type="submit" kind="line" style={{ minHeight: 48 }} disabled={typed.trim().toUpperCase() === code}>{code && !typed.trim() ? 'Remove' : 'Use'}</Button></form>
            {code && price?.promo_error && <p role="alert" className="problem" style={{ marginTop: 8 }}>{price.promo_error}</p>}
          </Card>
        </div>
        <aside><Card title="Your order">
          <CartLines />
          <div style={{ margin: '16px 0' }}>{problem ? <p role="alert" className="problem">{problem}</p> : price ? <Sum food={price.food_price} discount={price.discount} fee={price.customer_fee} total={price.total_price} code={price.promo_error ? null : code} /> : <span className="bone" role="status" aria-label="Working out the price" style={{ height: 80 }} />}</div>
          <Button big style={{ width: '100%' }} busy={busy} disabled={!open || !address || !price} onClick={() => void order()}>{!open ? 'Closed now' : !address ? 'Add an address first' : paying === 'cash' ? 'Order, pay in cash' : price ? `Pay ${birr(price.total_price)}` : 'Pay'}</Button>
        </Card></aside>
      </div>
      {adding && <AddressDialog onClose={() => setAdding(false)} onSaved={async (a) => { await reload(); setChosen(a.address_id); setNote(undefined); }} />}
    </div>
  );
}
