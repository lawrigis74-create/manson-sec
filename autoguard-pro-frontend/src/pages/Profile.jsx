// src/pages/Profile.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { profileApi } from '../config/api';
import { 
  User, Lock, Save, AlertCircle, CheckCircle, IdCard 
} from 'lucide-react';

export default function Profile() {
  const { user: authUser, token, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState(null);
  const [formData, setFormData] = useState({
    first_name: '',
    surname: '',
    phone: '',
    email: '',
    old_password: '',
    new_password: '',
    confirm_new_password: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Fetch profile
  const fetchProfile = async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log("Fetching profile with token...");

      const response = await profileApi.getProfile(token);
      
      console.log("✅ RAW API RESPONSE:", response);

      // Extract the actual user object (this is the key fix)
      const userData = response.success && response.user ? response.user : response;

      console.log("Extracted userData:", userData);

      setProfileData(userData);

      // Populate form
      setFormData({
        first_name: userData.first_name || '',
        surname: userData.surname || '',
        phone: userData.phone || '',
        email: userData.email || '',
        old_password: '',
        new_password: '',
        confirm_new_password: '',
      });
    } catch (err) {
      console.error("❌ Fetch profile failed:", err);
      setErrorMsg(err.message || 'Failed to load profile');

      if (authUser) {
        setFormData({
          first_name: authUser.first_name || '',
          surname: authUser.surname || '',
          phone: authUser.phone || '',
          email: authUser.email || '',
          old_password: '',
          new_password: '',
          confirm_new_password: '',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setSuccessMsg('');
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    if (formData.new_password && formData.new_password !== formData.confirm_new_password) {
      setErrorMsg('New passwords do not match');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        first_name: formData.first_name.trim(),
        surname: formData.surname.trim(),
        phone: formData.phone || null,
        email: formData.email.trim(),
      };

      if (formData.new_password) {
        payload.old_password = formData.old_password;
        payload.new_password = formData.new_password;
      }

      await profileApi.updateProfile(payload, token);

      setSuccessMsg('Profile updated successfully!');
      setIsEditing(false);
      await fetchProfile(); // Refresh
    } catch (err) {
      console.error("Update error:", err);
      setErrorMsg(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  const currentProfile = profileData || authUser || {};

  return (
    <div className="min-h-screen px-4 py-12 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-14 h-14 bg-emerald-900/50 rounded-2xl">
              <User className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-4xl font-bold">My Profile</h1>
              <p className="mt-1 text-gray-400">Manage your personal information</p>
            </div>
          </div>

          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="px-6 py-3 font-medium transition-all bg-emerald-600 hover:bg-emerald-700 rounded-xl"
            >
              Edit Profile
            </button>
          )}
        </div>

        {successMsg && (
          <div className="flex items-center gap-4 p-5 mb-8 border bg-emerald-950/60 border-emerald-800 rounded-2xl text-emerald-300">
            <CheckCircle className="w-6 h-6 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-4 p-5 mb-8 text-red-300 border border-red-800 bg-red-950/60 rounded-2xl">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="p-8 border border-gray-800 shadow-2xl bg-gray-900/80 backdrop-blur-sm rounded-3xl">
          <form onSubmit={handleSubmit} className="space-y-10">

            {/* Personal Information */}
            <section>
              <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-emerald-400">
                <User size={24} /> Personal Information
              </h2>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="block mb-2 text-sm text-gray-400">First Name</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl disabled:opacity-60 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm text-gray-400">Surname</label>
                  <input
                    type="text"
                    name="surname"
                    value={formData.surname}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl disabled:opacity-60 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm text-gray-400">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl disabled:opacity-60 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm text-gray-400">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl disabled:opacity-60 focus:border-emerald-500"
                  />
                </div>
              </div>
            </section>

            {/* Account Details */}
            <section className="p-6 border border-gray-700 bg-gray-800/50 rounded-2xl">
              <h3 className="flex items-center gap-2 mb-4 text-xl font-medium text-gray-300">
                <IdCard size={22} /> Account Details
              </h3>
              <div className="grid grid-cols-1 gap-6 text-sm md:grid-cols-2">
                <div>
                  <span className="text-gray-500">Role:</span>
                  <p className="mt-1 font-medium text-white capitalize">
                    {currentProfile.role_name || currentProfile.role || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>
                  <p className="mt-1 font-medium text-emerald-400">
                    {currentProfile.status === 'approved' ? 'Active' : currentProfile.status || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">National ID:</span>
                  <p className="mt-1 font-medium text-white">
                    {currentProfile.national_id || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Date of Birth:</span>
                  <p className="mt-1 font-medium text-white">
                    {currentProfile.dob ? new Date(currentProfile.dob).toLocaleDateString('en-GB') : '—'}
                  </p>
                </div>
              </div>
            </section>

            {isEditing && (
              <section>
                <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-emerald-400">
                  <Lock size={24} /> Change Password (Optional)
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  <div>
                    <label className="block mb-2 text-sm text-gray-400">Current Password</label>
                    <input
                      type="password"
                      name="old_password"
                      value={formData.old_password}
                      onChange={handleChange}
                      className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm text-gray-400">New Password</label>
                    <input
                      type="password"
                      name="new_password"
                      value={formData.new_password}
                      onChange={handleChange}
                      className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm text-gray-400">Confirm New Password</label>
                    <input
                      type="password"
                      name="confirm_new_password"
                      value={formData.confirm_new_password}
                      onChange={handleChange}
                      className="w-full px-5 py-3 text-white bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500"
                    />
                  </div>
                </div>
              </section>
            )}

            {isEditing && (
              <div className="flex justify-end gap-4 mt-10">
                <button
                  type="button"
                  onClick={() => { setIsEditing(false); fetchProfile(); }}
                  className="px-8 py-3 transition-all bg-gray-700 hover:bg-gray-600 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`px-10 py-3 rounded-xl font-medium flex items-center gap-2 transition-all ${
                    saving ? 'bg-gray-600 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <Save size={20} />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}