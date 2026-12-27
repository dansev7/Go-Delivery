import { lazy, Suspense, useState, useEffect } from 'react';
import { Outlet, Route, Routes, Navigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import SignIn from '../pages/SigninPage';

// Each page is downloaded when it is first opened
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const RestaurantManagementPage = lazy(() => import('../pages/RestaurantManagementPage'));
const OrderManagementPage = lazy(() => import('../pages/OrderManagementPage'));
const MenuManagementPage = lazy(() => import('../pages/MenuManagementPage'));
const ReviewPage = lazy(() => import('../pages/ReviewPage'));
const UserManagementPage = lazy(() => import('../pages/UserManagementPage'));

const RestaurantRoutes = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('authToken')));

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      // Validate token if needed, e.g., make an API call to verify
      setIsAuthenticated(true);
    }
  }, []);

  const PrivateRoute = ({ element }) => {
    return isAuthenticated ? element : <Navigate to="/sign-in" />;
  };

  return (
    <Routes>
      <Route path='/sign-in' element={<SignIn setIsAuthenticated={setIsAuthenticated} />} />
      <Route path="/restaurant/*" element={<PrivateRoute element={<div className="flex"><Sidebar /><main className="flex-1 p-6"><Suspense fallback={null}><Outlet /></Suspense></main></div>} />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="restaurants" element={<RestaurantManagementPage />} />
        <Route path="orders" element={<OrderManagementPage />} />
        <Route path="menu" element={<MenuManagementPage />} />
        <Route path="reviews" element={<ReviewPage />} />
        <Route path="users" element={<UserManagementPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/sign-in" />} />
    </Routes>
  );
};

export default RestaurantRoutes;
