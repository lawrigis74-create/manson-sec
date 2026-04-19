// src/pages/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Shield, LogIn, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // API Base URL
  const API_BASE_URL = 'http://localhost:5001';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: email.trim().toLowerCase(),
        password,
      });

      const { success, token, user } = res.data;

      if (!success || !token || !user) {
        throw new Error('Invalid response from server');
      }

      // Only allow Guard role to login through this page
      const userRole = user.role?.toLowerCase();
      if (userRole !== 'guard') {
        setError('This login page is for Guards only. Please use Staff Login for other roles.');
        setLoading(false);
        return;
      }

      // Update AuthContext and localStorage
      login(token, user);

      console.log('✅ Guard login successful');

      // Guards go to dashboard
      navigate('/dashboard', { replace: true });

    } catch (err) {
      console.error('Guard Login error:', err.response?.data || err.message);
      
      const errorMessage = 
        err.response?.data?.message || 
        err.response?.data?.error || 
        'Invalid email or password';
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (!email) {
      setError('Please enter your email address first');
      return;
    }
    navigate('/forgot-password', { state: { email } });
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Top Header */}
      <header>
        <div className="max-w-6xl px-6 pt-8 pb-6 mx-auto">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <img 
                src="/logo.png" 
                alt="MSSL Logo" 
                className="w-auto h-30"
              />
            </div>
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-8 text-center">
              <div className="flex items-start gap-4 mb-6">
                <div className="flex items-center justify-start w-16 h-16">
                  <Shield className="text-white w-9 h-9" />
                </div>
                <h1 className="text-6xl font-bold tracking-tighter text-white">
                  Manson Surveillance Systems
                </h1>
              </div>
              
              <p className="mb-2 text-2xl font-medium text-emerald-200">Professional Security Solutions</p>
              <p className="text-lg text-emerald-400">Reliable • Trained • Always Ready</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Section */}
      <div className="flex justify-center min-h-[calc(100vh-130px)] px-6">

        {/* LEFT SIDE - Image Grid */}
        <div className="hidden lg:flex w-[48%] relative overflow-hidden">
          <div className="relative w-full mx-auto max-w-[520px] h-[620px]">
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-4 p-6">
              <div className="overflow-hidden border-4 border-emerald-600 rounded-3xl">
                <img src="/guard1.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-110" />
              </div>
              <div className="overflow-hidden border-4 border-emerald-600 rounded-3xl">
                <img src="/guard2.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-110" />
              </div>
              <div className="overflow-hidden border-4 border-emerald-600 rounded-3xl">
                <img src="/guard3.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-110" />
              </div>
              <div className="overflow-hidden border-4 border-emerald-600 rounded-3xl">
                <img src="/guard4.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-110" />
              </div>
              <div className="row-span-2 overflow-hidden border-4 border-emerald-600 rounded-3xl">
                <img src="/guard5.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-110" />
              </div>
              <div className="overflow-hidden border-4 border-emerald-600 rounded-3xl">
                <img src="/guard6.jpg" alt="" className="object-cover w-full h-full transition-transform duration-700 hover:scale-110" />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - Login Card */}
        <div className="flex items-center justify-center lg:justify-end w-full lg:w-[48%]">
          <div className="w-full max-w-lg">
            <div className="flex flex-col p-10 border shadow-2xl h-[520px] bg-emerald-950 border-emerald-700 rounded-3xl">

              <h1 className="mb-2 text-4xl font-bold text-center text-white">Guard Login</h1>
              <p className="mb-10 text-lg text-center text-emerald-300">
                Access your security dashboard
              </p>

              {error && (
                <div className="flex gap-3 p-4 mb-8 text-red-200 border border-red-700 bg-red-900/30 rounded-2xl">
                  <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <form onSubmit={handleLogin} className="flex flex-col flex-1 space-y-6">
                <div>
                  <label className="block mb-2 text-sm text-emerald-300">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-6 py-4 text-white border outline-none bg-zinc-900 border-emerald-700 rounded-2xl placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                    placeholder="guard@autoguardpro.co.ke"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm text-emerald-300">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-6 py-4 text-white border outline-none bg-zinc-900 border-emerald-700 rounded-2xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                    placeholder="••••••••"
                  />
                </div>

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-auto py-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-2xl font-semibold text-lg flex items-center justify-center gap-3 disabled:opacity-70 transition-all active:scale-[0.97]"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <LogIn className="w-6 h-6" />}
                  {loading ? "Signing in..." : "Sign In as Guard"}
                </button>

                {/* Forgot Password Button */}
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="w-full py-3 text-sm font-medium transition-colors text-emerald-400 hover:text-emerald-300"
                >
                  Forgot Password?
                </button>
              </form>

              <div className="mt-6 text-center">
                <button
                  onClick={() => navigate('/')}
                  className="text-sm transition-colors text-emerald-400 hover:text-emerald-300"
                >
                  ← Back to Landing Page
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;