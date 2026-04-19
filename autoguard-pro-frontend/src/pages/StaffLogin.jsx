// src/pages/StaffLogin.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, LogIn, Loader2, AlertCircle, UserCog } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const StaffLogin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // API Base URL
  const API_BASE_URL = 'http://localhost:5001';

  // Default HR credentials for demo
  const DEFAULT_HR = {
    email: 'hr@mansonsecurity.com',
    password: 'hr123'
  };

  // Main login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Clear old auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: email.trim().toLowerCase(),
        password,
      });

      const { success, token, user } = res.data;

      if (!success || !token || !user) {
        throw new Error('Invalid response from server');
      }

      const role = user?.role?.toLowerCase().trim() || '';

      // RESTRICTION: Guards are NOT allowed to login via Staff Login
      if (role === 'guard') {
        setError('Guards must use the dedicated Guard Login page. Please go to the Guard Login section.');
        setLoading(false);
        return;
      }

      // Update AuthContext only if role is allowed
      login(token, user);

      console.log('✅ Staff login successful', { role });

      // Role-based navigation
      const adminRoles = ['director', 'admin', 'general_manager', 'operational_manager'];

      if (adminRoles.includes(role)) {
        navigate('/dashboard', { replace: true });
      } 
      else if (['supervisor', 'receptionist', 'accountant', 'hr', 'sales and marketing',
                'store keeper', 'driver', 'client'].includes(role)) {
        navigate('/message', { replace: true });
      } 
      else {
        // Fallback for any other approved staff role
        navigate('/message', { replace: true });
      }

    } catch (err) {
      console.error('Staff Login error:', err.response?.data || err.message);
      
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Invalid email or password';
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Demo HR Login (remains unchanged)
  const loginAsHR = async () => {
    setError('');
    setLoading(true);

    try {
      // Clear old auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: DEFAULT_HR.email,
        password: DEFAULT_HR.password,
      });

      const { success, token, user } = res.data;

      if (!success || !token || !user) {
        throw new Error('Invalid response from server');
      }

      const role = user?.role?.toLowerCase().trim() || '';

      // Also block guard in demo (in case somehow HR account has guard role)
      if (role === 'guard') {
        setError('Guards must use the dedicated Guard Login page.');
        setLoading(false);
        return;
      }

      // Update AuthContext
      login(token, user);

      console.log('✅ HR Demo login successful');

      // HR goes to message portal
      navigate('/message', { replace: true });

    } catch (err) {
      console.error('Demo login error:', err.response?.data || err.message);
      
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Invalid email or password';
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-6 bg-zinc-950">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-amber-900/50 rounded-2xl">
            <Users className="w-12 h-12 text-amber-400" />
          </div>
          <h1 className="text-3xl font-bold text-white">Staff Login</h1>
          <p className="mt-2 text-amber-400">
            Supervisor • HR • Accountant • Receptionist • General Manager • Operational Manager •<br />
            Sales & Marketing • Store Keeper • Driver • Client
          </p>
          <p className="mt-1 text-xs text-amber-500">
            (Guards must use the separate Guard Login page)
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex gap-3 p-4 mb-6 text-red-200 border border-red-700 bg-red-900/30 rounded-2xl">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-5 py-4 placeholder-gray-500 bg-gray-800 border border-gray-700 outline-none rounded-2xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30"
              placeholder="staff@autoguardpro.co.ke"
            />
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-5 py-4 bg-gray-800 border border-gray-700 outline-none rounded-2xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-amber-600 hover:bg-amber-700 rounded-2xl font-semibold text-lg flex items-center justify-center gap-3 disabled:opacity-70 transition-all active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <LogIn className="w-6 h-6" />
            )}
            {loading ? 'Signing in...' : 'Sign In to Staff Portal'}
          </button>
        </form>

        {/* HR Demo Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={loginAsHR}
            disabled={loading}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 border border-emerald-500/30 rounded-2xl font-semibold flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-70"
          >
            <UserCog className="w-5 h-5" />
            Login as HR (Demo)
          </button>
          <p className="mt-2 text-xs text-center text-gray-500">
            Email: hr@mansonsecurity.com | Password: hr123
          </p>
        </div>

        {/* Back Link */}
        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/')}
            className="text-gray-400 transition-colors hover:text-amber-400"
          >
            ← Back to Landing Page
          </button>
        </div>
      </div>
    </div>
  );
};

export default StaffLogin;