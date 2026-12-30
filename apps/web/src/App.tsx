import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useVisitor, VisitorSession } from '@shared/session';
import { Empty, Toasts, Waiting } from '@shared/ui';
import { CartProvider } from './lib/cart';
import { FavoritesProvider } from './lib/favorites';
import LandingPage from './pages/LandingPage';
import { Layout } from './parts/Layout';

// Each page is downloaded when it is first opened
const FoodPage = lazy(() => import('./pages/FoodPage'));
const PlacePage = lazy(() => import('./pages/PlacePage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const OrderPage = lazy(() => import('./pages/OrderPage'));
const YouPage = lazy(() => import('./pages/YouPage'));
const AskPage = lazy(() => import('./pages/AskPage'));
const JoinPage = lazy(() => import('./pages/JoinPage'));
const SignInPage = lazy(() => import('./pages/SignInPage'));
const InfoPage = lazy(() => import('./pages/InfoPage'));

/** Pages that belong to an account. After signing in people come back to where they were going. */
function Own({ children }: { children: ReactNode }) {
  const { user, ready } = useVisitor();
  const { pathname, search } = useLocation();
  if (!ready) return <div className="wide page"><Waiting retry={() => {}} /></div>;
  return user ? children : <Navigate to={`/sign-in?to=${encodeURIComponent(pathname + search)}`} replace />;
}

export default function App() {
  return (
    <VisitorSession role="customer">
      <Toasts><CartProvider><FavoritesProvider><BrowserRouter><Suspense>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="food" element={<FoodPage />} />
            <Route path="restaurants/:id" element={<PlacePage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="orders" element={<Own><OrdersPage /></Own>} />
            <Route path="orders/:id" element={<Own><OrderPage /></Own>} />
            <Route path="you" element={<Own><YouPage /></Own>} />
            <Route path="ask" element={<AskPage />} />
            <Route path="join" element={<JoinPage />} />
            <Route path="sign-in" element={<SignInPage />} />
            <Route path="sign-up" element={<SignInPage />} />
            <Route path="help" element={<InfoPage page="help" />} />
            <Route path="terms" element={<InfoPage page="terms" />} />
            <Route path="privacy" element={<InfoPage page="privacy" />} />
            <Route path="*" element={<div className="wide page"><Empty title="This page does not exist"><Link className="button" to="/food">See restaurants</Link></Empty></div>} />
          </Route>
        </Routes>
      </Suspense></BrowserRouter></FavoritesProvider></CartProvider></Toasts>
    </VisitorSession>
  );
}
