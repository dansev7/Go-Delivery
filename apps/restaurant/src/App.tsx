import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ChartColumn, Check, Clock, Settings, Soup, Sparkles, Star, Utensils } from 'lucide-react';
import { SessionGate, useSession } from '@shared/session';
import { Shell, Tag, TimePlate, Toasts } from '@shared/ui';
import { KitchenProvider, useKitchen } from './lib/kitchen';
import LivePage from './pages/LivePage';

// Each page is downloaded when it is first opened
const MenuPage = lazy(() => import('./pages/MenuPage'));
const SalesPage = lazy(() => import('./pages/SalesPage'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'));
const InsightsPage = lazy(() => import('./pages/InsightsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function Pages() {
  const { restaurant, orders } = useKitchen();
  const { user } = useSession();
  const items = [
    { to: '/orders', title: 'Orders', icon: Soup, count: orders.filter((o) => o.order_status === 'pending').length },
    { to: '/menu', title: 'Menu', icon: Utensils },
    { to: '/sales', title: 'Sales', icon: ChartColumn },
    { to: '/insights', title: 'Insights', icon: Sparkles },
    { to: '/reviews', title: 'Reviews', icon: Star },
    { to: '/settings', title: 'Settings', icon: Settings },
  ];
  return (
    <Suspense>
      <Routes>
        <Route element={<Shell brand="Go Delivery" items={restaurant ? items : items.slice(-1)} name={user.name} detail={restaurant?.name ?? 'New restaurant'} picture={user.profile_picture} />}>
          {restaurant && (
            <>
              <Route path="/orders" element={<LivePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/sales" element={<SalesPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="/reviews" element={<ReviewsPage />} />
            </>
          )}
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to={restaurant ? '/orders' : '/settings'} replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

/** Shown beside the sign-in form, and marked as an example: it is no real order */
const ExampleOrder = () => (
  <div className="card" aria-label="Example of an order" role="img" style={{ display: 'grid', gap: 14, padding: 18 }}>
    <div className="row" style={{ justifyContent: 'space-between' }}><small>How an order looks</small><Tag>Example</Tag></div>
    <div className="row" style={{ justifyContent: 'space-between' }}><div className="row"><b className="figure" style={{ fontSize: 34 }}>6493</b><Tag tone="soon" icon={Clock}>Waiting 2 min</Tag></div><TimePlate size={72} time="2:35" label="promised" /></div>
    <div className="row" style={{ fontSize: 18, fontWeight: 700 }}><span style={{ minWidth: 30, height: 30, borderRadius: 8, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', fontSize: 15 }}>1</span>Penne Arrabbiata</div>
    <div className="row"><span className="button" style={{ minHeight: 44 }}><Check size={19} aria-hidden />Accept</span><span className="button line" style={{ minHeight: 44 }}>Details</span></div>
  </div>
);

export default function App() {
  return (
    <SessionGate role="restaurant_manager" title="The kitchen, on time." who="For restaurants" intro={<ExampleOrder />} points={['Every order between now and its promised minute', 'Pause new orders with one press when it gets too much', 'See what sells, and what to expect this week']} notAllowed="This page is for restaurants. Please use your restaurant account.">
      <Toasts><BrowserRouter><KitchenProvider><Pages /></KitchenProvider></BrowserRouter></Toasts>
    </SessionGate>
  );
}
