import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ChartColumn, Settings, Soup, Sparkles, Star, Utensils } from 'lucide-react';
import { SessionGate, useSession } from '@shared/session';
import { Shell, Toasts } from '@shared/ui';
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

export default function App() {
  return (
    <SessionGate role="restaurant_manager" title="The kitchen, on time." notAllowed="This page is for restaurants. Please use your restaurant account.">
      <Toasts><BrowserRouter><KitchenProvider><Pages /></KitchenProvider></BrowserRouter></Toasts>
    </SessionGate>
  );
}
