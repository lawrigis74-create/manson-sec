// src/components/ForgotPasswordModal.jsx
import React, { useState } from 'react';
import { Mail, Loader2, CheckCircle, AlertCircle, X } from 'lucide-react';

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('http://localhost:5001/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setMessage("A password reset link has been sent to your email. Please check your inbox and spam folder.");
      } else {
        setError(data.error || "Failed to send reset link. Please try again.");
      }
// Inside handleSubmit function - replace the catch block
    } catch (err) {
      console.error(err);
      setError("Failed to send reset link. Please check if your server is running and the route exists.");
    } finally {
      setLoading(false);
 
        }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90">
      <div className="w-full max-w-md bg-[#0a3d21] border border-emerald-700 rounded-3xl p-8 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Mail className="w-7 h-7 text-emerald-400" />
            <h2 className="text-3xl font-bold text-emerald-400">Forgot Password</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-emerald-400 hover:text-white transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        {success ? (
          <div className="py-10 text-center">
            <CheckCircle className="w-20 h-20 mx-auto mb-6 text-emerald-500" />
            <h3 className="mb-3 text-2xl font-semibold text-white">Reset Link Sent!</h3>
            <p className="leading-relaxed text-emerald-300">{message}</p>
            
            <button 
              onClick={onClose}
              className="w-full py-4 mt-8 text-lg font-semibold transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="flex items-start gap-3 p-4 text-red-300 border border-red-700 bg-red-900/30 rounded-2xl">
                <AlertCircle className="mt-0.5 shrink-0" size={22} />
                <p>{error}</p>
              </div>
            )}

            <div>
              <label className="block mb-2 text-sm text-emerald-300">Your Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-5 py-4 text-white bg-gray-900 border border-gray-700 focus:border-emerald-500 rounded-2xl outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 text-lg font-semibold transition-all bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl disabled:opacity-70 hover:brightness-110 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordModal;