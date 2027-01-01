import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useVisitor } from '@shared/session';
import { Empty, Photo, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { getCategories, getPlaces, getSuggestions, search } from '../lib/data';
import { useFavorites } from '../lib/favorites';
import { takesOrders, USUAL } from '../lib/when';
import { DishCard, PlaceCard } from '../parts/cards';
import { useTitle } from '../parts/Layout';
import { Wish } from './LandingPage';

const FILTERS = [['open', 'Open now'], ['fast', 'Within 30 minutes'], ['good', '4 stars and up'], ['liked', 'Favourites']] as const;

function Results({ wish }: { wish: string }) {
  const { data, error, reload } = useLoad(() => search(wish), wish);
  if (!data) return <Waiting error={error} retry={reload} />;
  if (data.wants.foreign_money) return <Empty title="Prices here are in birr" text="Write how much you would like to spend in birr, such as: pizza under 500 birr." />;
  if (!data.dishes.length) return <Empty title="Nothing fits that wish" text="Try fewer words, another dish or a higher price." />;
  return (
    <>
      <p style={{ margin: '6px 0 18px' }} role="status"><b>{plural(data.total, 'dish', 'dishes')}</b>{data.exact ? '' : '. Nothing fits exactly, but these come close.'}{data.wants.tastes.some((t) => ['fasting', 'vegetarian'].includes(t)) && <small> Found by name and description. If it must be strict, ask the restaurant first.</small>}</p>
      <div className="dishes">{data.dishes.map((d) => <DishCard key={d.menu_item_id} dish={d} />)}</div>
    </>
  );
}

function ForYou() {
  const { data } = useLoad(getSuggestions);
  if (!data?.dishes.length) return null;
  return <section style={{ marginBottom: 44 }}><h2 className="big" style={{ fontSize: 30, marginBottom: 16 }}>{data.personal ? 'For you' : 'Popular right now'}</h2><div className="dishes">{data.dishes.slice(0, 4).map((d) => <DishCard key={d.menu_item_id} dish={d} />)}</div></section>;
}

export default function FoodPage() {
  const [params, setParams] = useSearchParams();
  const { user } = useVisitor();
  const { liked } = useFavorites();
  const wish = params.get('q')?.trim() ?? '';
  const kind = params.get('kind') ?? '';
  const on = useMemo(() => new Set((params.get('only') ?? '').split(',').filter(Boolean)), [params]);
  useTitle(wish || 'Food');
  const { data, error, reload } = useLoad(async () => { const [places, categories] = await Promise.all([getPlaces(), getCategories()]); return { places, categories: categories.filter((c) => places.some((p) => p.category === c.name)) }; }, '', 60000);
  const set = (key: string, value: string) => setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p; }, { replace: true });
  const places = (data?.places ?? []).filter((p) => (!kind || p.category === kind) && (!on.has('open') || takesOrders(p)) && (!on.has('fast') || (p.average_delivery_time || USUAL) <= 30) && (!on.has('good') || Number(p.rating) >= 4) && (!on.has('liked') || liked.includes(p.restaurant_id)))
    .sort((a, b) => Number(takesOrders(b)) - Number(takesOrders(a)));
  return (
    <div className="wide page">
      <div className="stack" style={{ gap: 18, marginBottom: 34 }}><h1>{wish ? `“${wish}”` : 'What would you like to eat?'}</h1><Wish key={wish} start={wish} /></div>
      {wish ? <><Results wish={wish} /><p style={{ marginTop: 30 }}><button type="button" className="pill" onClick={() => set('q', '')}>Show all restaurants</button></p></> : (
        <>
          {user && !kind && on.size === 0 && <ForYou />}
          {!data ? <Waiting error={error} retry={reload} /> : (
            <>
              <div className="cats" role="group" aria-label="Kind of food">{data.categories.map((c) => <button key={c.category_id} type="button" aria-pressed={kind === c.name} onClick={() => set('kind', kind === c.name ? '' : c.name)}><Photo image={c.image} width={84} height={84} />{c.name}</button>)}</div>
              <div className="pills" role="group" aria-label="Only show" style={{ margin: '14px 0 26px' }}>{FILTERS.filter(([key]) => key !== 'liked' || user).map(([key, title]) => <button key={key} type="button" className="pill" aria-pressed={on.has(key)} onClick={() => { const next = new Set(on); if (!next.delete(key)) next.add(key); set('only', [...next].join(',')); }}>{title}</button>)}</div>
              {places.length === 0 ? <Empty title="No restaurant fits" text="Take away a filter, or look again later."><button type="button" className="button" onClick={() => setParams({}, { replace: true })}>Show all</button></Empty> : <div className="places">{places.map((p) => <PlaceCard key={p.restaurant_id} place={p} />)}</div>}
            </>
          )}
        </>
      )}
    </div>
  );
}
