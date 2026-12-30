import { useEffect, useState, type FormEvent } from 'react';
import { Bike, Check, CookingPot, House, PackageCheck, Phone, ReceiptText, Star, type LucideIcon } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { errorText } from '@shared/api';
import { Avatar, Button, Card, Confirm, Dialog, Field, Photo, SunDisc, Tag, useToast, Waiting } from '@shared/ui';
import { useLive } from '@shared/useLive';
import { useLoad } from '@shared/useLoad';
import { whenText } from '@shared/orders';
import { birr } from '../../../../packages/mobile/format';
import { timeText } from '../../../../packages/mobile/time';
import { useCart } from '../lib/cart';
import { cancelOrder, checkPayment, complain, getOrder, getOrderItems, getPlace, isActive, needsPayment, rate, startPayment, TOPICS, type OrderDetails, type OrderItem } from '../lib/data';
import { sky } from '../lib/when';
import { City } from '../parts/City';
import { useTitle } from '../parts/Layout';
import { Sum } from '../parts/Sum';

const headline = (o: OrderDetails) => {
  if (needsPayment(o)) return 'Not paid yet';
  switch (o.order_status) {
    case 'pending': return `Waiting for ${o.restaurant_name}`;
    case 'confirmed': return `${o.restaurant_name} has your order`;
    case 'preparing': return `${o.restaurant_name} is cooking`;
    case 'ready': return 'Your food is ready for the rider';
    case 'on_the_way': return o.arrives_in !== null ? `About ${o.arrives_in} minutes away` : `${o.rider_name?.split(' ')[0] ?? 'The rider'} is on the way`;
    case 'delivered': return `Delivered at ${timeText(o.delivery_time ?? o.order_time)}`;
    default: return 'This order was cancelled';
  }
};

function Rate({ item, order, onClose }: { item: OrderItem; order: OrderDetails; onClose: () => void }) {
  const [stars, setStars] = useState(0);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!stars) return toast('Choose the stars first', true);
    setBusy(true);
    try { await rate(item.menu_item_id, order.restaurant_id, stars, String(new FormData(e.currentTarget).get('text')).trim()); toast('Thank you for your review'); onClose(); } catch (x) { toast(errorText(x), true); setBusy(false); }
  };
  return (
    <Dialog title={`How was the ${item.name}?`} onClose={onClose}>
      <form className="stack" style={{ gap: 16 }} onSubmit={submit}>
        <div role="radiogroup" aria-label="Stars" className="actions" style={{ gap: 4 }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={n === stars} aria-label={`${n} of 5 stars`} className="icon" onClick={() => setStars(n)}><Star size={34} aria-hidden fill={n <= stars ? 'var(--sun)' : 'none'} color={n <= stars ? '#b87400' : 'var(--edge)'} /></button>)}</div>
        <Field label="What would you tell a friend?"><textarea name="text" rows={3} maxLength={1000} /></Field>
        <div><Button type="submit" busy={busy}>Send review</Button></div>
      </form>
    </Dialog>
  );
}
function Complain({ order, onClose }: { order: OrderDetails; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try { await complain(order.order_id, String(f.get('topic')), String(f.get('message'))); toast('We have it. The answer shows up under You.'); onClose(); } catch (x) { toast(errorText(x), true); setBusy(false); }
  };
  return (
    <Dialog title="What went wrong?" onClose={onClose}>
      <form className="stack" style={{ gap: 16 }} onSubmit={submit}>
        <Field label="It is about"><select name="topic">{TOPICS.map(([value, title]) => <option key={value} value={value}>{title}</option>)}</select></Field>
        <Field label="What happened?"><textarea name="message" required minLength={5} maxLength={1000} rows={4} /></Field>
        <div><Button type="submit" busy={busy}>Send to the office</Button></div>
      </form>
    </Dialog>
  );
}

export default function OrderPage() {
  const id = Number(useParams().id);
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const go = useNavigate();
  const cart = useCart();
  const { data, error, reload } = useLoad(async () => { const [order, items] = await Promise.all([getOrder(id), getOrderItems(id)]); return { order, items }; }, id, 20000);
  useLive((ids) => { if (ids.includes(id)) void reload(); });
  const [asking, setAsking] = useState<'cancel' | 'complain' | OrderItem>();
  const [busy, setBusy] = useState('');
  useTitle(`Order ${id}`);

  // Back from Chapa: ask whether the money arrived, a few times, because it can take a moment
  const returned = params.get('paid') === '1';
  useEffect(() => {
    if (!returned) return;
    let stop = false;
    (async () => {
      for (let i = 0; i < 6 && !stop; i++) {
        if (await checkPayment(id).catch(() => false)) { await reload(); break; }
        await new Promise((r) => { setTimeout(r, 2500); });
      }
      if (!stop) setParams({}, { replace: true });
    })();
    return () => { stop = true; };
  }, [returned, id, reload, setParams]);

  if (!data) return <div className="wide page"><Waiting error={error} retry={reload} /></div>;
  const { order: o, items } = data;
  const time = (v: string | null) => (v ? timeText(v) : '');
  const cash = o.payment_method === 'cash';
  const steps: [LucideIcon, string, string, boolean][] = [
    [cash ? ReceiptText : Check, cash ? 'Order sent' : o.paid_at ? `Paid ${birr(o.total_price)}` : 'Not paid yet', time(cash ? o.order_time : o.paid_at), cash || Boolean(o.paid_at)],
    [CookingPot, `${o.restaurant_name} accepted`, time(o.confirmed_at), Boolean(o.confirmed_at)],
    [PackageCheck, 'Food is ready', time(o.ready_at), Boolean(o.ready_at ?? o.picked_up_at)],
    [Bike, 'On the way', time(o.picked_up_at), Boolean(o.picked_up_at)],
    [House, 'At your door', o.delivery_time ? time(o.delivery_time) : o.promised_at ? `about ${time(o.promised_at)}` : '', o.order_status === 'delivered'],
  ];
  const pay = async () => {
    setBusy('pay');
    try { const { checkout_url } = await startPayment(id); if (checkout_url) return window.location.assign(checkout_url); await reload(); } catch (e) { toast(errorText(e), true); }
    setBusy('');
  };
  const again = async () => {
    setBusy('again');
    try {
      const place = await getPlace(o.restaurant_id);
      const lines = items.flatMap((i) => {
        const dish = place.menu.find((d) => d.menu_item_id === i.menu_item_id);
        const choices = i.options.map((x) => dish?.options.find((g) => g.name === x.group)?.choices.find((c) => c.name === x.name && c.available)?.id);
        return dish && choices.every(Boolean) && dish.options.every((g) => !g.required || g.choices.some((c) => choices.includes(c.id))) ? [{ dish, choices: choices as string[], note: i.note ?? '', quantity: i.quantity }] : [];
      });
      if (!lines.length) { toast('These dishes are not on the menu any more', true); go(`/restaurants/${o.restaurant_id}`); }
      else { cart.add(place, lines, () => go('/checkout')); if (lines.length < items.length) toast('Some dishes are not available now', true); }
    } catch (e) { toast(errorText(e), true); }
    setBusy('');
  };
  const live = isActive(o);
  const now = sky();
  return (
    <div className="wide page">
      <div className={`way ${live && now === 'night' ? 'night' : ''}`} style={{ '--day': live ? (now === 'night' ? '#32102a' : `var(--${now})`) : 'var(--midday)' } as React.CSSProperties} role="status">
        <h1 style={{ fontSize: 'clamp(30px, 4.6vw, 54px)', maxWidth: '12em', position: 'relative', zIndex: 1 }}>{returned && needsPayment(o) ? 'Checking your payment' : headline(o)}</h1>
        {live && o.promised_at && <SunDisc size={156} time={timeText(o.promised_at)} label="at your door" />}
        <City night={live && now === 'night'} />
      </div>
      <div className="with-order" style={{ marginTop: 22 }}>
        <div className="stack">
          {needsPayment(o) && !returned && <Card title="Your order is saved"><p>The restaurant starts when it is paid. It is kept for an hour. If you were charged already, we notice that first.</p><div className="actions" style={{ marginTop: 14 }}><Button big busy={busy === 'pay'} onClick={() => void pay()}>Pay {birr(o.total_price)}</Button></div></Card>}
          {o.order_status === 'cancelled' ? <Card title="Cancelled">{o.cancel_reason && <p>Reason: {o.cancel_reason}</p>}{o.payment_status === 'paid' && <p>You get your {birr(o.total_price)} back.</p>}{o.payment_status === 'refunded' && <p>We returned {birr(o.total_price)}.</p>}</Card>
            : !needsPayment(o) && <Card><ol className="steps">{steps.map(([I, title, at, done]) => <li key={title} className={done ? 'done' : ''}><span><I size={19} aria-hidden /></span>{title}<span>{at}</span></li>)}</ol></Card>}
          {o.rider_name && live && <Card><div className="row"><Avatar name={o.rider_name} size={50} /><div className="grow"><b>{o.rider_name}</b><br /><small>{o.rider_vehicle ? `Comes by ${o.rider_vehicle}` : 'Your rider'}</small></div>{o.rider_phone && <a className="button soft" href={`tel:${o.rider_phone}`}><Phone size={18} aria-hidden />Call</a>}</div></Card>}
          {live && cash && <Card><b>Have {birr(o.total_price)} in cash ready for the rider</b></Card>}
          <div className="actions">
            {o.order_status === 'pending' && <Button kind="danger" onClick={() => setAsking('cancel')}>Cancel order</Button>}
            {(o.order_status === 'delivered' || o.order_status === 'cancelled') && <Button busy={busy === 'again'} onClick={() => void again()}>Order this again</Button>}
            {o.restaurant_phone && <a className="button line" href={`tel:${o.restaurant_phone}`}><Phone size={18} aria-hidden />Call {o.restaurant_name}</a>}
            {o.placed && <Button kind="line" onClick={() => setAsking('complain')}>Something went wrong</Button>}
          </div>
        </div>
        <aside><Card title={`Order ${o.order_id}`} side={<Tag>{whenText(o.order_time)}</Tag>}>
          <ul className="list" style={{ marginBottom: 14 }}>{items.map((i, n) => <li key={n} className="row" style={{ alignItems: 'start' }}><Photo image={i.image} width={52} height={52} /><div className="grow"><b>{i.quantity} {i.name}</b>{i.options.length > 0 && <><br /><small>{i.options.map((x) => x.name).join(', ')}</small></>}{o.order_status === 'delivered' && <><br /><button type="button" className="button soft" style={{ minHeight: 40, marginTop: 6 }} onClick={() => setAsking(i)}>Rate it</button></>}</div>{birr(Number(i.price) * i.quantity)}</li>)}</ul>
          <Sum food={o.food_price} discount={o.discount} fee={o.customer_fee} total={o.total_price} code={o.promo_code} />
          <p className="small" style={{ marginTop: 14 }}>To {o.delivery_address}</p>
        </Card></aside>
      </div>
      <p style={{ marginTop: 26 }}><Link to="/orders">All your orders</Link></p>
      {asking === 'cancel' && <Confirm title="Cancel this order?" text={o.payment_status === 'paid' ? `You get all your ${birr(o.total_price)} back.` : 'The restaurant has not started yet.'} action="Cancel order" onClose={() => setAsking(undefined)} onYes={async () => { try { await cancelOrder(id); } catch (e) { toast(errorText(e), true); } await reload(); setAsking(undefined); }} />}
      {asking === 'complain' && <Complain order={o} onClose={() => setAsking(undefined)} />}
      {typeof asking === 'object' && <Rate item={asking} order={o} onClose={() => setAsking(undefined)} />}
    </div>
  );
}
