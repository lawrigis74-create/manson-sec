// src/pages/StaffLogin.jsx
import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, Loader2, AlertCircle, ArrowLeft, Users } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from '../components/ChangePasswordModal';
import ForgotPasswordModal from '../components/ForgotPasswordModal';

const StaffLogin = () => {
  const navigate = useNavigate();
  const { login, loginWithToken } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await login({
        email: email.trim().toLowerCase(),
        password: password.trim(),
      });

      const user = data?.user;
      const role = (user?.role || user?.role_name || '').toLowerCase().trim();

      // Restrict access - Allow all roles EXCEPT Admin, Director, and Client
      const forbiddenRoles = ['admin', 'director', 'client'];

      if (forbiddenRoles.includes(role)) {
        setError('This portal is not for Admin, Director or Client accounts. Please use the appropriate login.');
        return;
      }

      if (data.mustChangePassword) {
        setCurrentUser(user);
        setShowChangePasswordModal(true);
        return;
      }

      navigate('/dashboard', { replace: true });

    } catch (err) {
      console.error('Staff Login error:', err);
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  // ==================== GOOGLE LOGIN HANDLER ====================
  // useCallback prevents handler recreation on every render, which can
  // trigger GoogleLogin to remount and re-initialize GSI multiple times.
  const handleGoogleSuccess = useCallback(async (credentialResponse) => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5001/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          token: credentialResponse.credential,
          role: 'staff'
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Google Authentication failed');
      }

      const userRole = (data?.user?.role || data?.user?.role_name || '').toLowerCase().trim();

      // Block Admin, Director, and Client from Staff Portal
      const forbiddenRoles = ['admin', 'director', 'client'];
      if (forbiddenRoles.includes(userRole)) {
        setError('This portal is not for Admin, Director or Client accounts. Please use the Management portal.');
        return;
      }

      // Account needs approval
      if (data.user && !data.token) {
        setError('Your staff account profile has been requested and is currently awaiting administration approval.');
        return;
      }

      // Successful Google Login
      if (data.token && data.user) {
        loginWithToken(data.user, data.token);
        console.log('✅ Google Login successful (Staff) → Routing to dashboard...');
        navigate('/dashboard', { replace: true });
      } else {
        throw new Error('Invalid response from server');
      }

    } catch (err) {
      console.error('Google authorization error:', err);
      setError(err.message || 'Google authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [loginWithToken, navigate]);

  const handleGoogleFailure = useCallback((error) => {
    console.error('Google Login Failed:', error);
    setError('Google authentication was cancelled or failed.');
  }, []);

  const handleForgotPassword = () => {
    if (!email.trim()) {
      setError('Please enter your email address first');
      return;
    }
    setShowForgotModal(true);
  };

  const handlePasswordChangeSuccess = () => {
    setShowChangePasswordModal(false);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      {/* Top Header */}
      <div className="bg-white border-b border-green-100">
        <div className="max-w-6xl px-6 py-6 mx-auto">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <img 
                src="/logo.png" 
                alt="Manson Security Logo" 
                className="w-auto h-16" 
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-green-900">
                MANSON SECURITY
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl px-6 py-16 mx-auto">
        <div className="flex justify-center">
          <div className="w-full max-w-md">
            <div className="p-10 bg-white border border-green-100 shadow-xl rounded-3xl">
              {/* Header */}
              <div className="mb-10 text-center">
                <div className="flex items-center justify-center w-20 h-20 mx-auto mb-5 bg-green-100 rounded-3xl">
                  <Users className="text-green-700 w-11 h-11" />
                </div>
                <h2 className="text-3xl font-bold text-green-900">Staff Login</h2>
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex gap-3 p-5 mb-8 text-red-700 border border-red-200 bg-red-50 rounded-2xl">
                  <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              {/* Google Login */}
              {/* FIX: width must be an integer (pixels). "100%" is not valid for GSI buttons. */}
              <div className="w-full flex flex-col items-center justify-center mb-6">
                <div className={`w-full flex justify-center ${loading ? 'opacity-50 pointer-events-none' : ''}`}>
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleFailure}
                    theme="filled_blue"
                    shape="rectangular"
                    text="continue_with"
                    width={400}
                  />
                </div>
              </div>

              <div className="relative flex py-2 mb-4 items-center">
                <div className="flex-grow border-t border-gray-200"></div>
                <span className="flex-shrink mx-4 text-xs text-gray-400 uppercase tracking-wider font-semibold">Or use credentials</span>
                <div className="flex-grow border-t border-gray-200"></div>
              </div>

              <form onSubmit={handleLogin} className="space-y-7">
                <div>
                  <label className="block mb-2 text-sm font-semibold text-green-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-5 py-4 transition bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600"
                    placeholder="staff@mansonsurv.co.ke"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm font-semibold text-green-700">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-5 py-4 transition bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white font-semibold text-lg rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-[0.985]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-6 h-6" />
                      Sign In to Staff Portal
                    </>
                  )}
                </button>
              </form>

              {/* Footer Links */}
              <div className="mt-8 space-y-4 text-center">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-medium text-green-700 transition hover:text-green-800"
                >
                  Forgot Password?
                </button>

                <button
                  onClick={() => navigate('/')}
                  className="flex items-center justify-center gap-2 mx-auto font-medium text-green-600 transition hover:text-green-800"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Home
                </button>
              </div>
            </div>

            {/* Security Note */}
            <p className="mt-6 text-sm text-center text-green-600">
              🔒 Secure Login • Staff Portal
            </p>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ChangePasswordModal
        isOpen={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
        user={currentUser}
        onSuccess={handlePasswordChangeSuccess}
      />

      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
      />
    </div>
  );
};

export default StaffLogin;
