// src/components/ProtectedRoute.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Map each role to its correct login portal.
const getLoginPathForRole = (user) => {
  if (!user) return '/login';
  const role = (user?.role || user?.role_name || '').toLowerCase().trim();
  if (['admin', 'director', 'client', 'general_manager'].includes(role)) return '/management-login';
  if (role === 'guard') return '/login';
  return '/staff-login';
};

const ProtectedRoute = () => {
  const { token, user, loading } = useAuth();
  const location = useLocation();

  // ✅ CRITICAL: Always wait for localStorage rehydration.
  // Without this, every page refresh looks like "not logged in" for ~50ms → false redirect.
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="text-center">
          <div className="w-10 h-10 mx-auto mb-4 border-4 rounded-full border-green-600 animate-spin border-t-transparent" />
          <p className="text-green-700 font-medium">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    console.warn('ProtectedRoute: No auth → redirecting', { path: location.pathname });
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  console.log('✅ ProtectedRoute: Access granted for', user?.first_name || user?.email || user?.surname);
  return <Outlet />;
};

export default ProtectedRoute;
