import { ThemeChoice } from '@shared/ThemeChoice';
import { useEffect } from 'react';
import { MessageCircleQuestion, ReceiptText, ShoppingBag, UserRound, Utensils } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useVisitor } from '@shared/session';
import { Avatar } from '@shared/ui';
import { birr, plural } from '../../../../packages/mobile/format';
import { useCart } from '../lib/cart';

export function useTitle(title: string) {
  useEffect(() => { document.title = `${title}, Go Delivery`; }, [title]);
}

export function Layout() {
  const { user } = useVisitor();
  const cart = useCart();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <a className="hidden" href="#content">Go to the content</a>
      <header className="top">
        <div className="wide">
          <Link to="/" className="brand">Go Delivery</Link>
          <nav aria-label="Main"><NavLink to="/food">Food</NavLink><NavLink to="/ask">Ask for ideas</NavLink>{user && <NavLink to="/orders">Orders</NavLink>}</nav>
          <div className="end">
            {cart.count > 0 && pathname !== '/checkout' && <Link to="/checkout" className="button sun" aria-label={`Your order, ${plural(cart.count, 'dish', 'dishes')}, ${birr(cart.total)}`}><ShoppingBag size={19} aria-hidden />{birr(cart.total)}</Link>}
            {user ? <Link to="/you" aria-label="You" style={{ display: 'grid' }}><Avatar name={user.name} image={user.profile_picture} size={42} /></Link> : <Link to="/sign-in" className="button line">Sign in</Link>}
          </div>
        </div>
      </header>
      <main className="site" id="content"><Outlet /></main>
      <footer className="foot">
        <div className="wide cols">
          <div><div className="brand" style={{ padding: 0 }}>Go Delivery</div><p style={{ marginTop: 12, maxWidth: '24em' }}><small>Food from restaurants in Addis Ababa, with the time it arrives.</small></p></div>
          <div><b>Eat</b><ul><li><Link to="/food">All restaurants</Link></li><li><Link to="/ask">Ask for ideas</Link></li><li><Link to="/orders">Your orders</Link></li></ul></div>
          <div><b>Work with us</b><ul><li><Link to="/join?as=restaurant">For restaurants</Link></li><li><Link to="/join?as=rider">For riders</Link></li></ul></div>
          <div><b>Good to know</b><ul><li><Link to="/help">Questions</Link></li><li><Link to="/terms">Terms</Link></li><li><Link to="/privacy">Privacy</Link></li></ul></div>
        </div>
        <div className="wide"><div className="look"><span>Theme</span><ThemeChoice /></div></div>
      </footer>
      <nav className="tabs" aria-label="Main, small screens">
        <NavLink to="/food"><Utensils size={22} aria-hidden />Food</NavLink>
        <NavLink to="/ask"><MessageCircleQuestion size={22} aria-hidden />Ask</NavLink>
        {cart.count > 0 && <NavLink to="/checkout"><ShoppingBag size={22} aria-hidden />Order<span className="count-dot">{cart.count}</span></NavLink>}
        <NavLink to="/orders"><ReceiptText size={22} aria-hidden />Orders</NavLink>
        <NavLink to="/you"><UserRound size={22} aria-hidden />You</NavLink>
      </nav>
    </>
  );
}
