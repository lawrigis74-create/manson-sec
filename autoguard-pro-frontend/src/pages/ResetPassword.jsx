// src/pages/ResetPassword.jsx
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Loader2, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');
  const userId = searchParams.get('id');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [validLink, setValidLink] = useState(true);

  // Validate link on mount
  useEffect(() => {
    if (!token || !userId) {
      setValidLink(false);
      setError("Invalid or missing reset link. Please request a new password reset.");
    }
  }, [token, userId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('http://localhost:5001/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, userId: parseInt(userId), newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      setSuccess(true);
      setError('');

      // Auto redirect after success
      setTimeout(() => {
        navigate('/login');
      }, 2500);

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to reset password. The link may have expired or is invalid.");
    } finally {
      setLoading(false);
    }
  };

  if (!validLink) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4 bg-linear-to-br from-gray-950 via-gray-900 to-black">
        <div className="w-full max-w-md p-10 text-center bg-gray-900 border border-red-700 rounded-3xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold text-white">Invalid Link</h2>
          <p className="mb-8 text-gray-400">{error}</p>
          <button
            onClick={() => navigate('/login')}
            className="px-8 py-4 font-semibold text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-linear-to-br from-gray-950 via-gray-900 to-black">
      <div className="w-full max-w-md p-10 bg-gray-900 border border-gray-700 rounded-3xl">
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-emerald-900/50 rounded-2xl">
            <Lock className="w-12 h-12 text-emerald-400" />
          </div>
          <h1 className="text-4xl font-bold text-white">Reset Password</h1>
          <p className="mt-3 text-gray-400">Enter your new secure password</p>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <CheckCircle className="w-20 h-20 mx-auto mb-6 text-emerald-500" />
            <h3 className="mb-3 text-2xl font-semibold text-emerald-400">Password Reset Successful!</h3>
            <p className="text-gray-300">Redirecting you to the login page...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 text-sm text-red-200 border border-red-700 bg-red-900/60 rounded-2xl">
                {error}
              </div>
            )}

            {/* New Password */}
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-300">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full p-4 pr-12 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:outline-none focus:border-emerald-500"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute text-gray-400 -translate-y-1/2 right-4 top-1/2 hover:text-white"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-300">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full p-4 pr-12 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:outline-none focus:border-emerald-500"
                  placeholder="Confirm new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute text-gray-400 -translate-y-1/2 right-4 top-1/2 hover:text-white"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center w-full gap-3 py-4 text-lg font-semibold transition-all bg-linear-to-r from-emerald-600 to-teal-600 rounded-2xl disabled:opacity-70 hover:brightness-110"
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Resetting Password...
                </>
              ) : (
                "Reset Password"
              )}
            </button>
          </form>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/login')}
            className="text-sm transition-colors text-emerald-400 hover:text-emerald-500"
          >
            ← Back to Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;