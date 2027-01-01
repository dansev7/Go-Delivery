import { useState } from 'react';
import { Avatar, Button, Card, Choice, Empty, Head, Stars, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { dayText } from '../../../../packages/mobile/time';
import { getReviews, getReviewSummary, REVIEW_PAGE, type Review, type ReviewFilter } from '../lib/data';
import { useRestaurant } from '../lib/kitchen';

export default function ReviewsPage() {
  const { restaurant_id } = useRestaurant();
  const { data: summary, error, reload } = useLoad(() => getReviewSummary(restaurant_id));
  const [show, setShow] = useState<ReviewFilter>('');
  const [pages, setPages] = useState(1);
  const latest = useLoad(async () => {
    let reviews: Review[] = [];
    let more = true;
    for (let page = 0; page < pages && more; page++) {
      const next = await getReviews(restaurant_id, show, reviews.at(-1)?.review_id);
      reviews = [...reviews, ...next];
      more = next.length === REVIEW_PAGE;
    }
    return { reviews, more };
  }, `${show} ${pages}`);
  if (!summary) return <><Head title="Reviews" /><Waiting error={error} retry={reload} /></>;
  const total = summary.stars.reduce((sum, s) => sum + s.count, 0);
  if (!total) return <><Head title="Reviews" /><Card><Empty title="No reviews yet" text="Customers can rate each dish after it was delivered." /></Card></>;
  const average = summary.stars.reduce((sum, s) => sum + s.rating * s.count, 0) / total;
  const shown = latest.data?.reviews;
  return (
    <>
      <Head title="Reviews" text={`${plural(total, 'review')} in total`} />
      <div className="grid">
        <div className="stack c4">
          <section className="card dark">
            <div className="row" style={{ alignItems: 'end', gap: 16 }}><b className="figure" style={{ fontSize: 84, lineHeight: 0.85 }}>{average.toFixed(1)}</b><Stars rating={average} size={22} /></div>
            <ul style={{ marginTop: 22, display: 'grid', gap: 10 }}>
              {[5, 4, 3, 2, 1].map((n) => {
                const count = summary.stars.find((s) => s.rating === n)?.count ?? 0;
                return <li key={n} className="row" aria-label={`${plural(count, 'review')} with ${plural(n, 'star')}`}><b style={{ width: 12 }}>{n}</b><span className="meter grow" style={{ background: 'rgba(255, 255, 255, .16)' }}><i style={{ width: `${(count / total) * 100}%`, background: 'var(--accent)' }} /></span><span style={{ width: 30, textAlign: 'right' }}>{count}</span></li>;
              })}
            </ul>
          </section>
          <Card title="By dish"><ul className="list">{summary.dishes.map((d) => <li key={d.name} className="row"><b className="grow">{d.name}</b><small>{plural(d.count, 'rating')}</small><b style={{ width: 34, textAlign: 'right' }}>{Number(d.average).toFixed(1)}</b></li>)}</ul></Card>
        </div>
        <Card title="Latest" className="c8" side={<Choice label="Show" value={show} onChange={(s) => { setShow(s); setPages(1); }} options={[['', 'All'], ['high', '4 and 5 stars'], ['low', '3 and below']]} />}>
          {!shown && <Waiting error={latest.error} retry={latest.reload} />}
          {shown?.length === 0 && <Empty title="No reviews like that" />}
          <ul className="list">
            {shown?.map((r) => (
              <li key={r.review_id} className="row" style={{ alignItems: 'start', padding: '18px 0' }}>
                <Avatar name={r.customer_name} image={r.customer_picture} size={44} />
                <div className="grow"><div className="row"><b className="grow">{r.customer_name}</b><small>{dayText(r.created_at)}</small></div><div className="actions" style={{ margin: '4px 0 6px' }}><Stars rating={r.rating} />{r.food_name && <small>{r.food_name}</small>}</div>{r.review_text && <p style={{ fontSize: 18 }}>{r.review_text}</p>}</div>
              </li>
            ))}
          </ul>
          {latest.data?.more && <div style={{ textAlign: 'center' }}><Button kind="line" onClick={() => setPages(pages + 1)}>Show more</Button></div>}
        </Card>
      </div>
    </>
  );
}
