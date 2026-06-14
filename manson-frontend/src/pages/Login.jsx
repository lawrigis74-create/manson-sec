// src/pages/Login.jsx
import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from '../components/ChangePasswordModal';
import ForgotPasswordModal from '../components/ForgotPasswordModal';

const Login = () => {
  const navigate = useNavigate();
  const { login, loginWithToken } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Modals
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
        password,
      });

      const userRole = (data?.user?.role || data?.user?.role_name || '').toLowerCase();

      if (!userRole.includes('guard')) {
        setError('This portal is for Guards only. Please use the correct login portal.');
        return;
      }

      if (data.mustChangePassword) {
        setCurrentUser(data.user);
        setShowChangePasswordModal(true);
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error('Login error:', err);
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
          role: 'guard'
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Google Authentication failed');
      }

      const userRole = (data?.user?.role || data?.user?.role_name || '').toLowerCase();

      if (!userRole.includes('guard')) {
        setError('This profile is not registered as a Guard. Please use the correct portal.');
        return;
      }

      if (data.user && !data.token) {
        setError('Your account has been initiated but requires HR verification before access.');
        return;
      }

      if (data.token && data.user) {
        loginWithToken(data.user, data.token);
        console.log('✅ Google Login successful → Routing to dashboard...');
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
              <p className="text-sm text-green-600">Guard Management System</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl px-6 py-12 mx-auto">
        <div className="flex flex-col items-center gap-16 lg:flex-row">
          
          {/* Left Side - Visual Grid */}
          <div className="hidden lg:block lg:w-5/12">
            <div className="relative">
              <div className="grid grid-cols-3 grid-rows-2 gap-4">
                <div className="overflow-hidden border border-green-100 shadow-md rounded-3xl">
                  <img src="/guard1.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 aspect-square hover:scale-105" />
                </div>
                <div className="overflow-hidden border border-green-100 shadow-md rounded-3xl">
                  <img src="/guard2.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 aspect-square hover:scale-105" />
                </div>
                <div className="overflow-hidden border border-green-100 shadow-md rounded-3xl">
                  <img src="/guard3.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 aspect-square hover:scale-105" />
                </div>
                <div className="overflow-hidden border border-green-100 shadow-md rounded-3xl">
                  <img src="/guard4.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 aspect-square hover:scale-105" />
                </div>
                <div className="col-span-1 row-span-2 overflow-hidden border border-green-100 shadow-md rounded-3xl">
                  <img src="/guard5.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-105" />
                </div>
                <div className="overflow-hidden border border-green-100 shadow-md rounded-3xl">
                  <img src="/guard6.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 aspect-square hover:scale-105" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Login Form Card */}
          <div className="flex justify-center w-full lg:w-7/12">
            <div className="w-full max-w-md">
              <div className="p-10 bg-white border border-green-100 shadow-xl rounded-3xl">
                <div className="mb-10 text-center">
                  <h2 className="text-3xl font-bold text-green-900">Guard Login</h2>
                  <p className="mt-2 text-green-600">Sign in to access your patrol dashboard</p>
                </div>

                {error && (
                  <div className="flex gap-3 p-5 mb-8 text-red-700 border border-red-200 bg-red-50 rounded-2xl">
                    <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" />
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
                      width={380}
                    />
                  </div>
                </div>

                <div className="relative flex py-2 mb-4 items-center">
                  <div className="flex-grow border-t border-gray-200"></div>
                  <span className="flex-shrink mx-4 text-xs text-gray-400 uppercase tracking-wider font-semibold">Or use email</span>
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
                      placeholder="guard@mansonsurv.co.ke"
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
                        Sign In as Guard
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-8 space-y-4 text-center">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="font-medium text-green-700 transition hover:text-green-800"
                  >
                    Forgot Password?
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="flex items-center justify-center gap-2 mx-auto font-medium text-green-600 transition hover:text-green-800"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                  </button>
                </div>
              </div>

              <p className="mt-6 text-sm text-center text-green-600">
                🔒 Secure Login • Guard Portal Only
              </p>
            </div>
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

export default Login;
