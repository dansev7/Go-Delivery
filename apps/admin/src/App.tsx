import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Bike, ClipboardCheck, LayoutDashboard, MessageCircleWarning, ReceiptText, Settings as SettingsIcon, Shapes, Sparkles, Star, Store, TicketPercent, UserRound, UsersRound, Wallet } from 'lucide-react';
import { SessionGate, useSession } from '@shared/session';
import { Shell, Toasts } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { getWaiting } from './lib/data';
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
const InsightsPage = lazy(() => import('./pages/InsightsPage'));
const ComplaintsPage = lazy(() => import('./pages/ComplaintsPage'));
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

const nav = (waiting?: { complaints: number; applications: number }) => [
  { to: '/overview', title: 'Overview', icon: LayoutDashboard },
  { to: '/orders', title: 'Orders', icon: ReceiptText },
  { to: '/complaints', title: 'Complaints', icon: MessageCircleWarning, count: waiting?.complaints },
  { to: '/insights', title: 'Insights', icon: Sparkles },
  { to: '/restaurants', title: 'Restaurants', icon: Store, group: 'Who' },
  { to: '/riders', title: 'Riders', icon: Bike },
  { to: '/people', title: 'People', icon: UsersRound },
  { to: '/applications', title: 'Applications', icon: ClipboardCheck, count: waiting?.applications },
  { to: '/money', title: 'Money', icon: Wallet, group: 'Business' },
  { to: '/promotions', title: 'Promotions', icon: TicketPercent },
  { to: '/reviews', title: 'Reviews', icon: Star },
  { to: '/categories', title: 'Categories', icon: Shapes },
  { to: '/settings', title: 'Settings', icon: SettingsIcon },
  { to: '/profile', title: 'You', icon: UserRound },
];

function Pages() {
  const { user } = useSession();
  const { data: waiting } = useLoad(getWaiting, '', 60000);
  return (
    <Suspense>
      <Routes>
        <Route element={<Shell brand="Go Delivery" items={nav(waiting)} name={user.name} detail="Administrator" picture={user.profile_picture} />}>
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
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/complaints" element={<ComplaintsPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <SessionGate role="admin" title="Every order in the city." who="For the office" points={['What needs a person comes first: late orders, refunds, complaints', 'Payouts, commission and the cash riders hold, in one place', 'Restaurants and riders join only after you approve them']} notAllowed="This page is for the office. Please use your administrator account.">
      <Toasts><BrowserRouter><Pages /></BrowserRouter></Toasts>
    </SessionGate>
  );
}
