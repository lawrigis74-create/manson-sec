// src/pages/ManagementLogin.jsx - Management Login (Red Theme)
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Award, LogIn, Loader2, AlertCircle } from 'lucide-react';

const ManagementLogin = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const res = await axios.post('http://localhost:5001/login', { email, password });

      const { token, user } = response.data;   // your backend already returns user

      landingpage(token, user);   // ← Pass the user object too

      // Then navigate
      navigate('/message');   // or wherever

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="management-login login-container">
      <div className="login-card">
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-red-900/50 rounded-2xl">
            <Award className="w-12 h-12 text-red-400" />
          </div>
          <h1 className="text-3xl font-bold">Management Login</h1>
          <p className="mt-2 text-red-400">Director • Admin • General Manager</p>
        </div>

        {error && (
          <div className="flex gap-3 p-4 mb-6 text-red-200 border border-red-700 bg-red-900/30 rounded-2xl">
            <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-5 py-4 placeholder-gray-500 bg-gray-800 border border-gray-700 outline-none rounded-2xl focus:border-red-500 focus:ring-2 focus:ring-red-500/30"
              placeholder="director@autoguardpro.co.ke"
            />
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-5 py-4 bg-gray-800 border border-gray-700 outline-none rounded-2xl focus:border-red-500 focus:ring-2 focus:ring-red-500/30"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-red-600 hover:bg-red-700 rounded-2xl font-semibold text-lg flex items-center justify-center gap-3 disabled:opacity-70 transition-all active:scale-[0.98]"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <LogIn className="w-6 h-6" />}
            {loading ? "Signing in..." : "Sign In to Management Portal"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button 
            onClick={() => navigate('/')}
            className="text-gray-400 transition-colors hover:text-red-400"
          >
            ← Back to Landing Page
          </button>
        </div>
      </div>
    </div>
  );
};

export default ManagementLogin;