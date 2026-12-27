import { useState } from 'react';
import { Avatar, Button, Card, Choice, Empty, Head, Stars, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../mobile-shared/format';
import { dayText } from '../../../../mobile-shared/time';
import { getReviews, type Review } from '../lib/data';
import { useRestaurant } from '../lib/kitchen';

const average = (reviews: Review[]) => reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

export default function ReviewsPage() {
  const { restaurant_id } = useRestaurant();
  const { data: reviews, error, reload } = useLoad(() => getReviews(restaurant_id));
  const [show, setShow] = useState<'all' | 'high' | 'low'>('all');
  const [limit, setLimit] = useState(20);
  if (!reviews) return <><Head title="Reviews" /><Waiting error={error} retry={reload} /></>;
  if (!reviews.length) return <><Head title="Reviews" /><Card><Empty title="No reviews yet" text="Customers can rate each dish after it was delivered." /></Card></>;

  const dishes = new Map<string, Review[]>();
  for (const r of reviews) if (r.food_name) dishes.set(r.food_name, [...(dishes.get(r.food_name) ?? []), r]);
  const shown = reviews.filter((r) => show === 'all' || (r.rating >= 4) === (show === 'high'));
  return (
    <>
      <Head title="Reviews" text={`${plural(reviews.length, 'review')} in total`} />
      <div className="grid">
        <div className="stack c4">
          <section className="card dark">
            <div className="row" style={{ alignItems: 'end', gap: 16 }}><b className="figure" style={{ fontSize: 84, lineHeight: 0.85 }}>{average(reviews).toFixed(1)}</b><Stars rating={average(reviews)} size={22} /></div>
            <ul style={{ marginTop: 22, display: 'grid', gap: 10 }}>
              {[5, 4, 3, 2, 1].map((n) => {
                const count = reviews.filter((r) => r.rating === n).length;
                return <li key={n} className="row" aria-label={`${plural(count, 'review')} with ${plural(n, 'star')}`}><b style={{ width: 12 }}>{n}</b><span className="meter grow" style={{ background: '#5b2a4f' }}><i style={{ width: `${(count / reviews.length) * 100}%`, background: 'var(--sun)' }} /></span><span style={{ width: 30, textAlign: 'right' }}>{count}</span></li>;
              })}
            </ul>
          </section>
          <Card title="By dish"><ul className="list">{[...dishes].sort((a, b) => b[1].length - a[1].length).map(([name, list]) => <li key={name} className="row"><b className="grow">{name}</b><small>{plural(list.length, 'rating')}</small><b style={{ width: 34, textAlign: 'right' }}>{average(list).toFixed(1)}</b></li>)}</ul></Card>
        </div>
        <Card title="Latest" className="c8" side={<Choice label="Show" value={show} onChange={setShow} options={[['all', 'All'], ['high', '4 and 5 stars'], ['low', '3 and below']]} />}>
          {shown.length === 0 && <Empty title="No reviews like that" />}
          <ul className="list">
            {shown.slice(0, limit).map((r) => (
              <li key={r.review_id} className="row" style={{ alignItems: 'start', padding: '18px 0' }}>
                <Avatar name={r.customer_name} image={r.customer_picture} size={44} />
                <div className="grow"><div className="row"><b className="grow">{r.customer_name}</b><small>{dayText(r.created_at)}</small></div><div className="actions" style={{ margin: '4px 0 6px' }}><Stars rating={r.rating} />{r.food_name && <small>{r.food_name}</small>}</div>{r.review_text && <p style={{ fontSize: 18 }}>{r.review_text}</p>}</div>
              </li>
            ))}
          </ul>
          {shown.length > limit && <div style={{ textAlign: 'center' }}><Button kind="line" onClick={() => setLimit(limit + 20)}>Show more</Button></div>}
        </Card>
      </div>
    </>
  );
}
