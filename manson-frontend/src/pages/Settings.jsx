// src/pages/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Camera, Save, Loader2, AlertCircle, CheckCircle, User, Bell, Palette, Globe } from 'lucide-react';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001',
});

const Settings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const queryClient = useQueryClient();

  // Fetch Settings + Profile Data
  const { 
    data: settingsData, 
    isLoading, 
    error: fetchError, 
    refetch 
  } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('No authentication token found');
      
      const res = await api.get('/settings', {
        headers: { 
          Authorization: `Bearer ${token}` 
        },
      });
      return res.data;
    },
    enabled: !!localStorage.getItem('token'),
    staleTime: 5 * 60 * 1000,
  });

  // Update General Settings Mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings) => {
      const token = localStorage.getItem('token');
      const res = await api.put('/settings', newSettings, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      showMessage('success', 'Settings updated successfully!');
    },
    onError: (err) => {
      showMessage('error', err.response?.data?.message || 'Failed to save settings');
    },
  });

  // Update Profile Mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (formData) => {
      const token = localStorage.getItem('token');
      const res = await api.put('/profile', formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    onSuccess: () => {
      setTimeout(() => refetch(), 800);
      showMessage('success', 'Profile updated successfully!');
    },
    onError: (err) => {
      showMessage('error', err.response?.data?.message || 'Failed to update profile');
    },
  });

  const [localSettings, setLocalSettings] = useState({});
  const [profileForm, setProfileForm] = useState({ fullName: '', email: '' });
  const [profilePicture, setProfilePicture] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saveMessage, setSaveMessage] = useState({ type: '', text: '' });

  // Sync backend data to local state
  useEffect(() => {
    if (settingsData?.success) {
      const data = settingsData;
      
      setLocalSettings(data.settings || {});
      setProfileForm({
        fullName: data.fullName || '',
        email: data.email || '',
      });

      if (data.profilePicture) {
        const fullImageUrl = data.profilePicture.startsWith('http')
          ? data.profilePicture
          : `${import.meta.env.VITE_API_URL || 'http://localhost:5001'}${data.profilePicture.startsWith('/') ? '' : '/'}${data.profilePicture}`;
        
        setPreviewUrl(fullImageUrl);
      } else {
        setPreviewUrl('');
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
    setTimeout(() => setSaveMessage({ type: '', text: '' }), 4500);
  };

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate(localSettings);
  };

  const handleSaveProfile = () => {
    const formData = new FormData();
    formData.append('fullName', profileForm.fullName);
    formData.append('email', profileForm.email);
    
    if (profilePicture) {
      formData.append('profilePicture', profilePicture);
    }

    updateProfileMutation.mutate(formData);
    setProfilePicture(null);
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Globe },
    { id: 'account', label: 'Account', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-green-700 animate-spin" />
          <p className="font-medium text-green-800">Loading settings...</p>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-6">
        <div className="w-full max-w-md p-8 text-center bg-white shadow-xl rounded-2xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h3 className="mb-2 text-2xl font-semibold text-green-800">Failed to load settings</h3>
          <p className="mb-6 text-green-700">{fetchError.message}</p>
          <button 
            onClick={() => refetch()}
            className="px-6 py-3 font-medium text-white transition bg-green-700 hover:bg-green-800 rounded-xl"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">
      <div className="max-w-4xl px-6 pt-8 mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold tracking-tight text-green-900">Settings</h1>
          <p className="mt-2 text-lg text-green-700">Manage your account and preferences</p>
        </div>

        {/* Message Toast */}
        {saveMessage.text && (
          <div className={`mb-8 p-4 rounded-2xl flex items-center gap-3 shadow-sm border ${
            saveMessage.type === 'success' 
              ? 'bg-green-50 border-green-200 text-green-800' 
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            {saveMessage.type === 'success' ? 
              <CheckCircle className="w-5 h-5 text-green-600" /> : 
              <AlertCircle className="w-5 h-5 text-red-600" />
            }
            <p className="font-medium">{saveMessage.text}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-8 border-b border-green-200">
          <div className="flex gap-8 pb-px overflow-x-auto hide-scroll">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-4 font-semibold text-sm transition-all border-b-2 -mb-px whitespace-nowrap
                    ${activeTab === tab.id 
                      ? 'border-green-700 text-green-800' 
                      : 'border-transparent text-green-600 hover:text-green-800'
                    }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Tab */}
        {activeTab === 'account' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            <h2 className="flex items-center gap-3 mb-8 text-2xl font-semibold text-green-900">
              <User className="w-6 h-6" /> Account Information
            </h2>

            {/* Profile Picture */}
            <div className="flex flex-col items-center mb-10">
              <div className="relative group">
                <div className="overflow-hidden border-4 border-white shadow-xl w-36 h-36 rounded-2xl">
                  <img
                    src={previewUrl || '/default-avatar.png'}
                    alt="Profile"
                    className="object-cover w-full h-full"
                    onError={(e) => {
                      e.target.src = '/default-avatar.png';
                    }}
                  />
                </div>
                
                <label className="absolute p-3 transition-all bg-white shadow-md cursor-pointer bottom-2 right-2 hover:bg-green-50 rounded-xl active:scale-95">
                  <Camera className="w-5 h-5 text-green-700" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="mt-4 text-sm text-green-600">Click camera icon to change photo</p>
            </div>

            {/* Profile Form */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-semibold text-green-700">Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={profileForm.fullName}
                  onChange={handleProfileChange}
                  className="w-full px-5 py-3.5 bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600 transition"
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-semibold text-green-700">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={profileForm.email}
                  onChange={handleProfileChange}
                  className="w-full px-5 py-3.5 bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600 transition"
                />
              </div>
            </div>

            <button
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending}
              className="mt-10 w-full flex items-center justify-center gap-3 bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white font-semibold py-4 rounded-2xl transition-all active:scale-[0.985]"
            >
              {updateProfileMutation.isPending ? (
                <Loader2 className="animate-spin" size={22} />
              ) : (
                <Save size={22} />
              )}
              Save Profile Changes
            </button>
          </div>
        )}

        {/* General Tab */}
        {activeTab === 'general' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            <h2 className="mb-8 text-2xl font-semibold text-green-900">General Settings</h2>
            
            <div className="space-y-8">
              <div>
                <label className="block mb-3 text-sm font-semibold text-green-700">Language</label>
                <select
                  value={localSettings.language || 'en'}
                  onChange={(e) => handleSelectChange('language', e.target.value)}
                  className="w-full md:w-80 px-5 py-3.5 bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600"
                >
                  <option value="en">English</option>
                  <option value="sw">Swahili</option>
                  <option value="es">Español</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            <h2 className="flex items-center gap-3 mb-8 text-2xl font-semibold text-green-900">
              <Bell className="w-6 h-6" /> Notifications
            </h2>
            
            <div className="flex items-center justify-between py-4 border-b border-green-100">
              <div>
                <p className="font-semibold">Push Notifications</p>
                <p className="text-sm text-green-600">Receive notifications about updates and activity</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!localSettings.notifications}
                  onChange={() => handleToggle('notifications')}
                  className="sr-only peer"
                />
                <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-700"></div>
              </label>
            </div>
          </div>
        )}

        {/* Appearance Tab */}
        {activeTab === 'appearance' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            <h2 className="flex items-center gap-3 mb-8 text-2xl font-semibold text-green-900">
              <Palette className="w-6 h-6" /> Appearance
            </h2>
            
            <div className="flex items-center justify-between py-4 border-b border-green-100">
              <div>
                <p className="font-semibold">Dark Mode</p>
                <p className="text-sm text-green-600">Switch between light and dark themes</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!localSettings.darkMode}
                  onChange={() => handleToggle('darkMode')}
                  className="sr-only peer"
                />
                <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-700"></div>
              </label>
            </div>
          </div>
        )}

        {/* Save Button */}
        {(activeTab === 'general' || activeTab === 'notifications' || activeTab === 'appearance') && (
          <div className="flex justify-end mt-10">
            <button
              onClick={handleSaveSettings}
              disabled={updateSettingsMutation.isPending}
              className="flex items-center gap-3 bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white font-semibold px-10 py-4 rounded-2xl transition-all active:scale-[0.985] shadow-md"
            >
              {updateSettingsMutation.isPending ? (
                <Loader2 className="animate-spin" size={22} />
              ) : (
                <Save size={22} />
              )}
              Save Changes
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;