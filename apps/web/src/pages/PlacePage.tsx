import { Clock3, MapPin, Phone, Plus } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Card, Empty, Photo, Stars, TimePlate, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr } from '../../../../packages/mobile/format';
import { choiceNames, priceOf } from '../../../../packages/mobile/cartLines';
import { dayText } from '../../../../packages/mobile/time';
import { useCart } from '../lib/cart';
import { getPlace } from '../lib/data';
import { arrival, stateText, takesOrders } from '../lib/when';
import { LikeButton, Rated } from '../parts/cards';
import { Count, DishDialog } from '../parts/DishDialog';
import { useTitle } from '../parts/Layout';

export function CartLines() {
  const { lines, setQuantity } = useCart();
  return (
    <ul className="list">{lines.map((l) => (
      <li key={l.key} className="row" style={{ alignItems: 'start' }}>
        <div className="grow"><b>{l.dish.name}</b>{l.choices.length > 0 && <><br /><small>{choiceNames(l.dish, l.choices)}</small></>}{l.note.trim() && <><br /><small>“{l.note.trim()}”</small></>}<br />{birr(priceOf(l.dish, l.choices) * l.quantity)}</div>
        <Count value={l.quantity} name={l.dish.name} onChange={(n) => setQuantity(l.key, n)} />
      </li>
    ))}</ul>
  );
}

export default function PlacePage() {
  const id = Number(useParams().id);
  const [params, setParams] = useSearchParams();
  const cart = useCart();
  const { data: p, error, reload } = useLoad(() => getPlace(id), id, 60000);
  useTitle(p?.name ?? 'Restaurant');
  if (!p) return <div className="wide page"><Waiting error={error} retry={reload} /></div>;
  const open = takesOrders(p);
  const at = arrival(p.average_delivery_time);
  const here = cart.place?.restaurant_id === id;
  const chosen = p.menu.find((d) => d.menu_item_id === Number(params.get('dish')));
  const openDish = (dish?: number) => setParams(dish ? { dish: String(dish) } : {}, { replace: true, preventScrollReset: true });
  const kinds = [...new Set(p.menu.map((d) => d.category ?? 'Dishes'))];
  return (
    <>
      <div className="cover"><Photo image={p.image ?? p.logo} alt="" width="100%" height={360} /></div>
      <div className="wide page">
        <div className="row" style={{ flexWrap: 'wrap', alignItems: 'start', marginBottom: 26 }}>
          <div className="grow" style={{ minWidth: 260, display: 'grid', gap: 9 }}>
            <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 52px)' }}>{p.name}</h1>
            <div className="actions" style={{ gap: '8px 18px' }}><Rated rating={p.rating} count={p.rating_count} /><span className="stars"><Clock3 size={17} aria-hidden />{stateText(p)}</span>{p.location && <span className="stars"><MapPin size={17} aria-hidden />{p.location}</span>}{p.phone_number && <a className="stars" href={`tel:${p.phone_number}`}><Phone size={17} aria-hidden />{p.phone_number}</a>}</div>
          </div>
          <LikeButton place={p} />
          {open && <TimePlate size={112} time={at.time} label="at yours" />}
        </div>
        <div className="with-order">
          <div className="stack" style={{ gap: 34 }}>
            {p.menu.length === 0 && <Empty title="Nothing on the menu today" />}
            {kinds.map((kind) => (
              <section key={kind}>
                {kinds.length > 1 && <h2 style={{ marginBottom: 12, fontSize: 23 }}>{kind}</h2>}
                <div className="menu-list">{p.menu.filter((d) => (d.category ?? 'Dishes') === kind).map((d) => {
                  const n = here ? cart.quantityOf(d.menu_item_id) : 0;
                  return (
                    <button key={d.menu_item_id} type="button" className="menu-item" onClick={() => openDish(d.menu_item_id)}>
                      <span><b>{d.name}</b><small>{d.description}</small><span>{birr(d.price)}</span>{d.rating_count > 0 && <Rated rating={d.rating} count={d.rating_count} />}</span>
                      <span className="pic"><Photo image={d.image} width={124} height={110} style={{ borderRadius: 14 }} /><span className="plus" aria-hidden>{n || <Plus size={20} />}</span></span>
                    </button>
                  );
                })}</div>
              </section>
            ))}
            {p.reviews.length > 0 && <section><h2 style={{ marginBottom: 12, fontSize: 23 }}>What guests say</h2><ul className="list">{p.reviews.map((r) => <li key={r.review_id}><div className="actions"><Stars rating={r.rating} /><small>{r.customer_name}, {dayText(r.created_at)}{r.food_name && `, about ${r.food_name}`}</small></div><p style={{ marginTop: 5 }}>{r.review_text}</p></li>)}</ul></section>}
          </div>
          <aside className="side-order"><Card title="Your order">
            {here && cart.lines.length ? <><CartLines /><Link className="button big" style={{ width: '100%', marginTop: 16 }} to="/checkout">To the checkout, {birr(cart.total)}</Link></> : <p className="small">{open ? 'Press a dish to add it.' : `${stateText(p)}. You can look at the menu.`}</p>}
          </Card></aside>
        </div>
      </div>
      {here && cart.count > 0 && <div className="basket"><Link className="button big" style={{ flex: 1, justifyContent: 'space-between', boxShadow: '0 10px 30px rgba(16,23,20,.3)' }} to="/checkout"><span>See your order, {cart.count}</span><span>{birr(cart.total)}</span></Link></div>}
      {chosen && <DishDialog key={chosen.menu_item_id} dish={chosen} place={p} open={open} onClose={() => openDish()} />}
    </>
  );
}
