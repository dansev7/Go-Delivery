import { Link, useSearchParams } from 'react-router-dom';
import { Assistant } from '@shared/Assistant';
import { useVisitor } from '@shared/session';
import { Card, Empty } from '@shared/ui';
import type { FoodAnswer } from '../lib/data';
import { DishCard } from '../parts/cards';
import { useTitle } from '../parts/Layout';

export default function AskPage() {
  useTitle('Ask for ideas');
  const { user, ready } = useVisitor();
  const [params] = useSearchParams();
  if (!ready) return null;
  return (
    <div className="narrow page">
      <h1 style={{ marginBottom: 8 }}>What are you in the mood for?</h1>
      <p className="lead" style={{ marginBottom: 26 }}>Tell me about your hunger, your budget or your plans. I look through the menus that are open now.</p>
      {user ? (
        <Assistant<FoodAnswer> url="/assistant/food" hello={`Hello ${user.name.split(' ')[0]}. What would you like to eat?`} first={params.get('q') ?? undefined} placeholder="Something warm for two, up to 600 birr"
          starters={['What should I eat tonight?', 'Spicy chicken', 'I have 300 birr', 'Fasting food']}
          extra={(a) => (a.dishes.length > 0 ? <div className="dishes" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))' }}>{a.dishes.map((d) => <DishCard key={d.menu_item_id} dish={d} />)}</div> : null)} />
      ) : <Card><Empty title="Sign in to ask" text="Then the answers can also go by what you ordered before."><Link className="button" to="/sign-in?to=/ask">Sign in</Link></Empty></Card>}
    </div>
  );
}
