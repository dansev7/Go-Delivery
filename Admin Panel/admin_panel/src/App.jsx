import { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, Outlet } from 'react-router-dom';
import Sidebar from './components/Sidebar/Sidebar';
import SignIn from './pages/SignIn';

// Each page is downloaded when it is first opened
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const RestaurantManagementPage = lazy(() => import('./pages/RestaurantManagementPage'));
const OrderManagementPage = lazy(() => import('./pages/OrderManagementPage'));
const CategoryManagementPage = lazy(() => import('./pages/CategoryManagementPage'));
const RiderManagementPage = lazy(() => import('./pages/RiderManagementPage'));
const UserManagementPage = lazy(() => import('./pages/UserManagementPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

const App = () => {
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
    <Router>
      <Routes>
        <Route path="/sign-in" element={<SignIn setIsAuthenticated={setIsAuthenticated} />} />
        <Route path="/admin/*" element={<PrivateRoute element={<div className="flex"><Sidebar /><main className="flex-1 p-6"><Suspense fallback={null}><Outlet /></Suspense></main></div>} />}>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="restaurants" element={<RestaurantManagementPage />} />
          <Route path="orders" element={<OrderManagementPage />} />
          <Route path="categories" element={<CategoryManagementPage />} />
          <Route path="riders" element={<RiderManagementPage />} />
          <Route path='users' element={<UserManagementPage/>}></Route>
          <Route path='profile' element={<ProfilePage/>}></Route>
        </Route>
        <Route path="/" element={<Navigate to="/sign-in" />} />
      </Routes>
    </Router>
  );
};

export default App;
