import { useState, type FormEvent } from 'react';
import { Check, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { getPlaces, getPopular, search } from '../lib/data';
import { arrival, MEALS, sky, takesOrders, USUAL } from '../lib/when';
import { DishCard } from '../parts/cards';
import { City } from '../parts/City';
import { useTitle } from '../parts/Layout';

const WISHES = ['Spicy chicken', 'Fasting food', 'Something sweet under 250 birr', 'Breakfast, fast', 'Cheap pizza'];

export function Wish({ start = '' }: { start?: string }) {
  const [text, setText] = useState(start);
  const go = useNavigate();
  return (
    <form className="wish" role="search" onSubmit={(e: FormEvent) => { e.preventDefault(); go(text.trim() ? `/food?q=${encodeURIComponent(text.trim())}` : '/food'); }}>
      <label><Search size={22} aria-hidden /><span className="hidden">What would you like to eat?</span><input value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Shiro for less than 250 birr" /></label>
      <Button type="submit" style={{ minHeight: 50 }}>Find food</Button>
    </form>
  );
}

export default function LandingPage() {
  useTitle('Food in Addis Ababa');
  const { data: places } = useLoad(getPlaces, '', 60000);
  const { data: popular } = useLoad(getPopular);
  const [wish, setWish] = useState(WISHES[0]!);
  const { data: found } = useLoad(() => search(wish), wish);
  const open = (places ?? []).filter(takesOrders);
  const soonest = open.length ? Math.min(...open.map((p) => p.average_delivery_time || USUAL)) : USUAL;
  const at = arrival(soonest);
  const now = sky();
  const go = useNavigate();
  return (
    <>
      <section className={`sky ${now}`} style={{ '--day': now === 'night' ? '#32102a' : `var(--${now})` } as React.CSSProperties}>
        <City night={now === 'night'} />
        <div className="wide">
          <div className="say">
            <h1 className="big">{open.length || !places ? `Order now, eat by ${at.time}` : 'The kitchens open again soon'}</h1>
            <p className="lead">{open.length ? `${plural(open.length, 'restaurant')} in Addis Ababa ${open.length === 1 ? 'is' : 'are'} cooking right now. You see when your food arrives before you order.` : 'You see when your food arrives before you order.'}</p>
            <Wish />
            <div className="pills">{WISHES.slice(0, 4).map((w) => <button key={w} type="button" className="pill" onClick={() => go(`/food?q=${encodeURIComponent(w)}`)}>{w}</button>)}</div>
          </div>
          <div className="sun-disc"><b className="figure">{at.time}</b><span>{open.length ? `${MEALS[now]} at your door` : 'a new day'}</span></div>
        </div>
      </section>

      {popular && popular.length > 0 && (
        <section className="block"><div className="wide">
          <header><h2 className="big">What the city is eating</h2><p className="lead">Most ordered in the last 30 days.</p></header>
          <div className="dishes">{popular.slice(0, 8).map((d) => <DishCard key={d.menu_item_id} dish={d} />)}</div>
        </div></section>
      )}

      <section className="block" style={{ background: 'var(--tint)' }}><div className="wide">
        <header><h2 className="big">Say what you feel like</h2><p className="lead">Write it as you would tell a friend. These are real searches through the menus of today.</p></header>
        <div className="try">
          <div className="pills" role="group" aria-label="Try a wish">{WISHES.map((w) => <button key={w} type="button" className="pill" aria-pressed={w === wish} onClick={() => setWish(w)}>{w}</button>)}</div>
          <div className="dishes" style={{ minHeight: 300 }} aria-live="polite">
            {found ? found.dishes.slice(0, 3).map((d) => <DishCard key={d.menu_item_id} dish={d} />) : [1, 2, 3].map((n) => <span key={n} className="bone" style={{ height: 300, borderRadius: 20 }} />)}
            {found?.dishes.length === 0 && <p>No kitchen offers that today. Try another wish.</p>}
          </div>
        </div>
      </div></section>

      <section className="block"><div className="wide">
        <header><h2 className="big">From the pan to your gate</h2></header>
        <ol className="three">
          <li><span className="nr">1</span><h2>See when it arrives</h2><p>Every restaurant shows a time, not a guess hidden behind the checkout. The full price is there too, before you order.</p></li>
          <li><span className="nr">2</span><h2>Pay your way</h2><p>Telebirr, bank or card through Chapa. Where it is offered, pay the rider in cash at the door.</p></li>
          <li><span className="nr">3</span><h2>Watch it come closer</h2><p>Accepted, cooked, on the way: each step shows up the moment it happens, with your rider’s name and number.</p></li>
        </ol>
      </div></section>

      <section className="block plum"><div className="wide pair">
        <div className="say"><h2 className="big">Take it with you</h2><p className="lead">The Go Delivery app has everything of this page, tells you when something happens, and saves the exact spot of your gate.</p>
          <ul className="ticks">{['A notification for every step', 'Your address with the exact spot for the rider', 'Standard or Ethiopian clock'].map((t) => <li key={t}><Check size={21} aria-hidden />{t}</li>)}</ul></div>
        <div className="phones"><img src="/shots/phone-home.webp" alt="Home page of the app with the time food arrives" loading="lazy" /><img src="/shots/phone-order.webp" alt="Following an order in the app" loading="lazy" /><img src="/shots/phone-ask.webp" alt="Asking the food assistant" loading="lazy" /></div>
      </div></section>

      <section className="block"><div className="wide pair turn">
        <div className="say"><h2 className="big">For restaurants: the kitchen, on time</h2><p className="lead">One screen shows every order between now and its promised minute.</p>
          <ul className="ticks">{['See what sells, what is slipping and what to expect this week', 'Ask questions about your own figures in plain words', 'Pause new orders with one press when it gets too much'].map((t) => <li key={t}><Check size={21} aria-hidden />{t}</li>)}</ul>
          <Link className="button big" to="/join?as=restaurant">Bring your restaurant</Link></div>
        <img className="shot" src="/shots/restaurant.webp" alt="Restaurant dashboard with sales, forecast and dishes" loading="lazy" />
      </div></section>

      <section className="block" style={{ background: 'var(--tint)' }}><div className="wide pair">
        <div className="say"><h2 className="big">For riders: the best trip first</h2><p className="lead">Near food that is ready comes on top. You see what you earn before you say yes.</p>
          <ul className="ticks">{['Skip a delivery without a reason', 'Earnings by day, and the busiest hours of the city', 'A dark screen after sunset'].map((t) => <li key={t}><Check size={21} aria-hidden />{t}</li>)}</ul>
          <Link className="button big" to="/join?as=rider">Ride with us</Link></div>
        <div className="phones"><img src="/shots/rider-offer.webp" alt="A delivery offered in the rider app" loading="lazy" /><img src="/shots/rider-way.webp" alt="A delivery on its way in the rider app" loading="lazy" /></div>
      </div></section>
    </>
  );
}
