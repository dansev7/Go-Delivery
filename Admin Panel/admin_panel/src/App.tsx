import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Bike, LayoutDashboard, ReceiptText, Settings as SettingsIcon, Shapes, Star, Store, TicketPercent, UserRound, UsersRound, Wallet } from 'lucide-react';
import { SessionGate, useSession } from '@shared/session';
import { Shell, Toasts } from '@shared/ui';
import OverviewPage from './pages/OverviewPage';

// Each page is downloaded when it is first opened
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const RestaurantsPage = lazy(() => import('./pages/RestaurantsPage'));
const RidersPage = lazy(() => import('./pages/RidersPage'));
const PeoplePage = lazy(() => import('./pages/PeoplePage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const MoneyPage = lazy(() => import('./pages/MoneyPage'));
const PromosPage = lazy(() => import('./pages/PromosPage'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

const NAV = [
  { to: '/overview', title: 'Overview', icon: LayoutDashboard },
  { to: '/orders', title: 'Orders', icon: ReceiptText },
  { to: '/restaurants', title: 'Restaurants', icon: Store },
  { to: '/riders', title: 'Riders', icon: Bike },
  { to: '/people', title: 'People', icon: UsersRound },
  { to: '/money', title: 'Money', icon: Wallet },
  { to: '/promotions', title: 'Promotions', icon: TicketPercent },
  { to: '/reviews', title: 'Reviews', icon: Star },
  { to: '/categories', title: 'Categories', icon: Shapes },
  { to: '/settings', title: 'Settings', icon: SettingsIcon },
  { to: '/profile', title: 'You', icon: UserRound },
];

function Pages() {
  const { user } = useSession();
  return (
    <Suspense>
      <Routes>
        <Route element={<Shell brand="Go Delivery" items={NAV} name={user.name} detail="Administrator" picture={user.profile_picture} />}>
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/restaurants" element={<RestaurantsPage />} />
          <Route path="/riders" element={<RidersPage />} />
          <Route path="/people" element={<PeoplePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/money" element={<MoneyPage />} />
          <Route path="/promotions" element={<PromosPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <SessionGate role="admin" title="Every order in the city." notAllowed="This page is for the office. Please use your administrator account.">
      <Toasts><BrowserRouter><Pages /></BrowserRouter></Toasts>
    </SessionGate>
  );
}
