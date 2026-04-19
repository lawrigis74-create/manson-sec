// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = () => {
  const { token, user, isLoading } = useAuth();
  const location = useLocation();

  // 1. Still verifying session → show loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <div className="text-center">
          <div className="w-10 h-10 mx-auto mb-4 border-4 rounded-full border-emerald-600 animate-spin border-t-transparent"></div>
          <p className="text-lg text-emerald-300">Verifying your session...</p>
        </div>
      </div>
    );
  }

  // 2. Better authentication check
  const isAuthenticated = !!token && !!user;

  // Optional: You can add role-based check later
  // const hasRequiredRole = !requiredRole || user?.role === requiredRole;

  if (!isAuthenticated) {
    console.warn('ProtectedRoute: Access denied - redirecting to login', {
      hasToken: !!token,
      hasUser: !!user,
      user: user ? Object.keys(user) : null,
    });

    return (
      <Navigate
        to="/LandingPage"          // Changed from /landingpage
        replace
        state={{ from: location }}   // Important: remember where user wanted to go
      />
    );
  }

  // 3. Success
  console.log('✅ ProtectedRoute: Access granted', {
    userId: user?.id || user?._id || user?.user_id || user?.UserID,
    role: user?.role,
  });

  return <Outlet />;
};

export default ProtectedRoute;