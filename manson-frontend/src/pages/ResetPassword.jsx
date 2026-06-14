// src/pages/ResetPassword.jsx
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Loader2, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // PRO FIX: We only need the secure JWT token from the URL parameters
  const token = searchParams.get('token');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [validLink, setValidLink] = useState(true);

  // Validate link presence on mount
  useEffect(() => {
    if (!token) {
      setValidLink(false);
      setError("Invalid or missing secure authentication token. Please request a new password reset link.");
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      // PRO FIX: Updated URL endpoint to point precisely to the /api/auth namespace
      const res = await fetch('http://localhost:5001/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to reset password');
      }

      setSuccess(true);

      // Smooth programmatic UX redirection
      setTimeout(() => {
        navigate('/login');
      }, 2500);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to reset password. The link may have expired or is corrupted.");
    } finally {
      setLoading(false);
    }
  };

  if (!validLink) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4 bg-[#051e10]">
        <div className="w-full max-w-md p-10 text-center bg-[#0a3d21] border border-red-700 rounded-3xl shadow-2xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-6 text-red-400" />
          <h2 className="mb-4 text-3xl font-bold text-white">Invalid Link</h2>
          <p className="mb-8 text-emerald-200">{error}</p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-4 font-semibold text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl shadow-lg"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-[#051e10]">
      <div className="w-full max-w-md p-10 bg-[#0a3d21] border border-emerald-700 rounded-3xl shadow-2xl">
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-emerald-900/50 border border-emerald-600 rounded-2xl">
            <Lock className="w-12 h-12 text-emerald-400" />
          </div>
          <h1 className="text-4xl font-bold text-white">Reset Password</h1>
          <p className="mt-3 text-emerald-300">Enter your new secure password</p>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <CheckCircle className="w-20 h-20 mx-auto mb-6 text-emerald-400" />
            <h3 className="mb-3 text-2xl font-semibold text-white">Password Reset Successful!</h3>
            <p className="text-emerald-300">Redirecting you to the login screen...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 text-sm text-red-200 border border-red-700 bg-red-900/40 rounded-2xl flex gap-3">
                <AlertCircle size={20} className="shrink-0 mt-0.5 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            {/* New Password */}
            <div>
              <label className="block mb-2 text-sm font-medium text-emerald-300">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full p-4 pr-12 text-white bg-gray-900/80 border border-emerald-800 rounded-2xl focus:outline-none focus:border-emerald-500"
                  placeholder="Enter new password (min 8 chars)"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500 hover:text-emerald-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block mb-2 text-sm font-medium text-emerald-300">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full p-4 pr-12 text-white bg-gray-900/80 border border-emerald-800 rounded-2xl focus:outline-none focus:border-emerald-500"
                  placeholder="Confirm new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500 hover:text-emerald-300 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 text-lg font-semibold text-white transition-all bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl disabled:opacity-70 hover:brightness-110 flex items-center justify-center gap-3 shadow-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Updating Database...
                </>
              ) : (
                "Reset Password"
              )}
            </button>
          </form>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/landingpage')}
            className="text-sm text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
          >
            ← Back to Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;