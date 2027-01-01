import { Heart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useVisitor } from '@shared/session';
import { Photo, TimePlate, Tag, useToast } from '@shared/ui';
import { birr } from '../../../../packages/mobile/format';
import type { FoundDish, Place } from '../lib/data';
import { useFavorites } from '../lib/favorites';
import { arrival, arrivalText, stateText, takesOrders } from '../lib/when';

export const Rated = ({ rating, count }: { rating: string; count: number }) => (count > 0 ? <span className="stars"><Star size={16} fill="var(--accent)" color="var(--warning)" aria-hidden />{Number(rating).toFixed(1)}<small>({count})</small></span> : <small>New</small>);

export const DishCard = ({ dish: d }: { dish: FoundDish }) => (
  <Link className={`dish ${d.open ? '' : 'shut'}`} to={`/restaurants/${d.restaurant_id}?dish=${d.menu_item_id}`}>
    <span className="pic"><Photo image={d.image} alt="" width="100%" height={176} />{!d.open && <Tag>Closed now</Tag>}</span>
    <span className="body">
      <b>{d.name}</b>
      <small>{d.restaurant_name}</small>
      {d.reason && <small style={{ color: 'var(--success)', fontWeight: 600 }}>{d.reason}</small>}
      <span className="last"><span className="price">{birr(d.price)}</span>{d.open && <small>by {arrivalText(d.average_delivery_time)}</small>}</span>
    </span>
  </Link>
);

export function LikeButton({ place }: { place: Pick<Place, 'restaurant_id' | 'name'> }) {
  const { user } = useVisitor();
  const { liked, like } = useFavorites();
  const toast = useToast();
  const on = liked.includes(place.restaurant_id);
  return <button type="button" className="like" aria-pressed={on} aria-label={`${place.name} is a favourite`} onClick={() => (user ? like(place.restaurant_id, !on) : toast('Sign in to keep favourites'))}><Heart size={21} strokeWidth={2.2} aria-hidden /></button>;
}

export function PlaceCard({ place: p }: { place: Place }) {
  const open = takesOrders(p);
  const at = arrival(p.average_delivery_time);
  return (
    <article className={`place ${open ? '' : 'shut'}`}>
      <Link to={`/restaurants/${p.restaurant_id}`}>
        <Photo image={p.image ?? p.logo} width="100%" height={200} />
        <span><b style={{ fontSize: 20 }}>{p.name}</b><br /><small>{[p.category, p.location].filter(Boolean).join(', ')}</small></span>
        <span className="row" style={{ gap: 12 }}><Rated rating={p.rating} count={p.rating_count} /><small>{stateText(p)}</small></span>
      </Link>
      {open && <TimePlate size={92} time={at.time} label="at yours" />}
      <LikeButton place={p} />
    </article>
  );
}
