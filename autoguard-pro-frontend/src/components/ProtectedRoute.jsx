// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = () => {
  const { token, user, isLoading } = useAuth();

  // Show loading spinner while checking authentication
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

  // More flexible authentication check (handles different ID field names)
  const isAuthenticated = !!token && !!user && (
    user.id || 
    user.user_id || 
    user._id || 
    user.UserID
  );

  if (!isAuthenticated) {
    console.warn('ProtectedRoute: User not authenticated - redirecting to landingpage', {
      hasToken: !!token,
      hasUser: !!user,
      userKeys: user ? Object.keys(user) : null,
      userRole: user?.role
    });
    return <Navigate to="/landingpage" replace />;
  }

  // Success - render protected content
  console.log('✅ ProtectedRoute: Access granted for role:', user?.role);
  return <Outlet />;
};

export default ProtectedRoute;