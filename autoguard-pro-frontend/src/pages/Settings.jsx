// src/pages/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Camera, Save, Loader2, AlertCircle } from 'lucide-react';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001', // Updated to match your backend port
});

const Settings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const queryClient = useQueryClient();

  // Fetch user settings
  const { 
    data: settingsData, 
    isLoading, 
    error: fetchError 
  } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('No authentication token found');

      const res = await api.get('/settings', {  // ← Fixed: removed extra /api
        headers: { 
          Authorization: `Bearer ${token}` 
        },
      });
      return res.data;
    },
    enabled: !!localStorage.getItem('token'),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Update Settings Mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings) => {
      const token = localStorage.getItem('token');
      const res = await api.put('/settings', newSettings, {  // ← Fixed: removed extra /api
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err) => {
      console.error(err);
    },
  });

  // Update Profile Mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (formData) => {
      const token = localStorage.getItem('token');
      const res = await api.put('/profile', formData, {  // ← Fixed: removed extra /api
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err) => {
      console.error(err);
    },
  });

  const [localSettings, setLocalSettings] = useState({});
  const [profileForm, setProfileForm] = useState({ fullName: '', email: '' });
  const [profilePicture, setProfilePicture] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saveMessage, setSaveMessage] = useState({ type: '', text: '' });

  // Sync fetched data to local state - FIXED infinite loop
  useEffect(() => {
    if (settingsData) {
      const settings = settingsData.settings || settingsData;

      setLocalSettings(settings || {});

      setProfileForm({
        fullName: settingsData.fullName || settingsData.user?.fullName || '',
        email: settingsData.email || settingsData.user?.email || '',
      });

      if (settingsData.profilePicture) {
        setPreviewUrl(settingsData.profilePicture);
      }
    }
  }, [settingsData]);

  const handleToggle = (key) => {
    setLocalSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectChange = (key, value) => {
    setLocalSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleProfileChange = (e) => {
    setProfileForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePicture(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const showMessage = (type, text) => {
    setSaveMessage({ type, text });
    setTimeout(() => setSaveMessage({ type: '', text: '' }), 4000);
  };

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate(localSettings, {
      onSuccess: () => showMessage('success', 'Settings updated successfully!'),
      onError: (err) => showMessage('error', err.response?.data?.message || 'Failed to save settings'),
    });
  };

  const handleSaveProfile = () => {
    const formData = new FormData();
    formData.append('fullName', profileForm.fullName);
    formData.append('email', profileForm.email);
    if (profilePicture) {
      formData.append('profilePicture', profilePicture);
    }

    updateProfileMutation.mutate(formData, {
      onSuccess: () => showMessage('success', 'Profile updated successfully!'),
      onError: (err) => showMessage('error', err.response?.data?.message || 'Failed to update profile'),
    });
  };

  const tabs = [
    { id: 'general', label: 'General' },
    { id: 'account', label: 'Account' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'appearance', label: 'Appearance' },
  ];

  // Loading State
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  // Fetch Error State
  if (fetchError) {
    return (
      <div className="max-w-4xl p-8 mx-auto">
        <div className="flex items-center gap-3 p-6 text-red-400 border border-red-800 bg-red-950 rounded-2xl">
          <AlertCircle size={28} />
          <div>
            <p className="font-semibold">Error loading settings</p>
            <p>{fetchError.message}</p>
            <p className="mt-1 text-sm">Check your backend server and API routes</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl min-h-screen p-6 mx-auto text-gray-100 bg-gray-950">
      <h1 className="mb-2 text-3xl font-bold">Settings</h1>
      <p className="mb-8 text-gray-400">Manage your account and preferences</p>

      {/* Success / Error Message */}
      {saveMessage.text && (
        <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
          saveMessage.type === 'success' ? 'bg-green-900/50 border border-green-700 text-green-400' 
                                         : 'bg-red-900/50 border border-red-700 text-red-400'
        }`}>
          {saveMessage.type === 'success' ? <Save size={20} /> : <AlertCircle size={20} />}
          {saveMessage.text}
        </div>
      )}

      {/* Tabs */}
      <nav className="flex mb-8 border-b border-gray-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3 font-medium border-b-2 transition-all ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-500'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Account Tab */}
      {activeTab === 'account' && (
        <div className="space-y-8">
          <h2 className="text-2xl font-semibold">Account Information</h2>

          <div className="p-8 bg-gray-900 border border-gray-800 rounded-2xl">
            {/* Profile Picture */}
            <div className="flex flex-col items-center mb-8">
              <div className="relative w-32 h-32 mb-4">
                <img
                  src={previewUrl || '/default-avatar.png'}
                  alt="Profile"
                  className="object-cover w-32 h-32 border-4 border-gray-800 rounded-full shadow-lg"
                />
                <label className="absolute bottom-0 right-0 p-2 text-white transition bg-blue-600 rounded-full cursor-pointer hover:bg-blue-700">
                  <Camera size={20} />
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              </div>
              <p className="text-sm text-gray-500">Click camera to change profile picture</p>
            </div>

            {/* Name & Email */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={profileForm.fullName}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={profileForm.email}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <button
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending}
              className="flex items-center justify-center w-full gap-2 px-8 py-3 mt-8 text-white transition bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-70"
            >
              {updateProfileMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
              Save Profile Changes
            </button>
          </div>
        </div>
      )}

      {/* General Tab */}
      {activeTab === 'general' && (
        <div className="p-6 bg-gray-900 border border-gray-800 rounded-2xl">
          <h2 className="mb-6 text-xl font-semibold">General Settings</h2>
          <div className="flex items-center justify-between py-4">
            <div>
              <p className="font-medium">Language</p>
              <p className="text-sm text-gray-500">Preferred language</p>
            </div>
            <select
              value={localSettings.language || 'en'}
              onChange={(e) => handleSelectChange('language', e.target.value)}
              className="px-5 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:outline-none focus:border-blue-600"
            >
              <option value="en">English</option>
              <option value="sw">Swahili</option>
              <option value="es">Español</option>
            </select>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Notifications</h2>
          <div className="flex items-center justify-between p-6 bg-gray-900 border border-gray-800 rounded-2xl">
            <div>
              <p className="font-medium">Push Notifications</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={!!localSettings.notifications}
                onChange={() => handleToggle('notifications')}
                className="sr-only peer"
              />
              <div className="w-12 h-6 bg-gray-700 peer-focus:ring-4 peer-focus:ring-blue-500 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6"></div>
            </label>
          </div>
        </div>
      )}

      {/* Appearance Tab */}
      {activeTab === 'appearance' && (
        <div className="p-6 bg-gray-900 border border-gray-800 rounded-2xl">
          <h2 className="mb-6 text-xl font-semibold">Appearance</h2>
          <div className="flex items-center justify-between py-4">
            <div>
              <p className="font-medium">Dark Mode</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={!!localSettings.darkMode}
                onChange={() => handleToggle('darkMode')}
                className="sr-only peer"
              />
              <div className="w-12 h-6 bg-gray-700 peer-focus:ring-4 peer-focus:ring-blue-500 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6"></div>
            </label>
          </div>
        </div>
      )}

      {/* Global Save Button */}
      {(activeTab === 'general' || activeTab === 'notifications' || activeTab === 'appearance') && (
        <div className="flex justify-end mt-10">
          <button
            onClick={handleSaveSettings}
            disabled={updateSettingsMutation.isPending}
            className="flex items-center gap-2 px-10 py-3 text-white transition bg-blue-600 rounded-2xl hover:bg-blue-700 disabled:opacity-70"
          >
            {updateSettingsMutation.isPending && <Loader2 className="animate-spin" size={20} />}
            Save Changes
          </button>
        </div>
      )}
    </div>
  );
};

export default Settings;