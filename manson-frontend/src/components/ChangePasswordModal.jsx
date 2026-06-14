// src/components/ChangePasswordModal.jsx
import React, { useState } from 'react';
import { Lock, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';

const ChangePasswordModal = ({ isOpen, onClose, user, onSuccess }) => {
  const [currentTempPassword, setCurrentTempPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }

    setLoading(true);

    try {
      // Call your backend API here
      const res = await fetch('http://localhost:5001/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          currentTempPassword,
          newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to change password");

      onSuccess(); // Close modal and redirect
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    // Reset form
    setCurrentTempPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    onClose(); // This must be called to close the modal
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-gray-900 rounded-3xl border border-gray-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600/20 rounded-2xl flex items-center justify-center">
              <Lock className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">Change Password</h2>
              <p className="text-sm text-gray-400">First time login - Set your new password</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex gap-3 p-4 text-red-400 bg-red-900/30 border border-red-700 rounded-2xl">
              <AlertCircle size={22} className="shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          {/* Current Temporary Password */}
          <div>
            <label className="block mb-2 text-sm text-gray-400">Current Temporary Password</label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentTempPassword}
                onChange={(e) => setCurrentTempPassword(e.target.value)}
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none"
                placeholder="Enter temporary password"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showCurrent ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block mb-2 text-sm text-gray-400">New Password</label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-gray-800 border border-gray-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none"
                placeholder="Enter new password"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showNew ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-gray-500">
              Minimum 8 characters with uppercase, lowercase and number
            </p>
          </div>

          {/* Confirm New Password */}
          <div>
            <label className="block mb-2 text-sm text-gray-400">Confirm New Password</label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none"
                placeholder="Confirm new password"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 py-4 text-white font-semibold bg-gray-700 hover:bg-gray-600 transition-colors rounded-2xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-4 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 transition-colors rounded-2xl flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Changing...
                </>
              ) : (
                "Change Password"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;