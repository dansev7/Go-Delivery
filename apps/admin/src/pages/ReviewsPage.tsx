import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Avatar, Button, Card, Choice, Confirm, Empty, Head, IconButton, Stars, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { dayText } from '../../../../packages/mobile/time';
import { deleteReview, getReviews, REVIEW_PAGE, type Review, type ReviewFilter } from '../lib/data';
import { useSave } from '../lib/useSave';

export default function ReviewsPage() {
  const [show, setShow] = useState<ReviewFilter>('low');
  const [pages, setPages] = useState(1);
  const [removing, setRemoving] = useState<Review>();
  const { save } = useSave();
  const { data, error, reload } = useLoad(async () => {
    let reviews: Review[] = [];
    let more = true;
    for (let page = 0; page < pages && more; page++) {
      const next = await getReviews(show, reviews.at(-1)?.review_id);
      reviews = [...reviews, ...next];
      more = next.length === REVIEW_PAGE;
    }
    return { reviews, more };
  }, `${show} ${pages}`);
  return (
    <>
      <Head title="Reviews" text="Low ratings show where something goes wrong"><Choice label="Show" value={show} onChange={(s) => { setShow(s); setPages(1); }} options={[['low', '3 and below'], ['high', '4 and 5 stars'], ['', 'All']]} /></Head>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <Card>
          {data.reviews.length === 0 && <Empty title={show === 'low' ? 'No low ratings' : 'No reviews yet'} />}
          <ul className="list">
            {data.reviews.map((r) => (
              <li key={r.review_id} className="row" style={{ alignItems: 'start', padding: '16px 0' }}>
                <Avatar name={r.customer_name} image={r.customer_picture} size={44} />
                <div className="grow"><b>{r.restaurant_name}</b>{r.food_name && <small>, {r.food_name}</small>}<div className="actions" style={{ margin: '4px 0 6px' }}><Stars rating={r.rating} /><small>{r.customer_name}, {dayText(r.created_at)}</small></div>{r.review_text && <p>{r.review_text}</p>}</div>
                <IconButton label={`Delete the review of ${r.customer_name}`} icon={Trash2} onClick={() => setRemoving(r)} />
              </li>
            ))}
          </ul>
          {data.more && <div style={{ textAlign: 'center' }}><Button kind="line" onClick={() => setPages(pages + 1)}>Show more</Button></div>}
        </Card>
      )}
      {removing && <Confirm title="Delete this review?" text="Do this only for insults, private details or spam, not because the rating is low. It no longer counts for the restaurant." action="Delete review" onClose={() => setRemoving(undefined)} onYes={async () => { await save(() => deleteReview(removing.review_id), 'The review is deleted'); await reload(); setRemoving(undefined); }} />}
    </>
  );
}
