// src/pages/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import HRDashboard from './HRDashboard';
import { 
  Shield, User, Clock, Calendar, TrendingUp, 
  Bell, Moon 
} from 'lucide-react';

const Dashboard = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [recentActivities] = useState([
    { id: 1, message: "Your leave request for 20th April was approved", time: "2 hours ago", type: "success" },
    { id: 2, message: "Salary advance processed for March", time: "Yesterday", type: "info" },
    { id: 3, message: "Team meeting scheduled for tomorrow 10:00 AM", time: "3 days ago", type: "info" },
  ]);

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
            <p className="text-gray-400">Loading dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-3xl">
            <div className="mx-auto mb-6 text-6xl">⚠️</div>
            <h2 className="mb-4 text-2xl font-bold">Access Denied</h2>
            <p className="mb-6 text-gray-400">Please log in to view the dashboard.</p>
          </div>
        </div>
      </Layout>
    );
  }

  // HR gets full dedicated dashboard
  if (user.role?.toLowerCase() === 'hr') {
    return <HRDashboard />;
  }

  // Normal Staff / Employee Dashboard with common features
  return (
    <Layout>
      <div className="max-w-6xl px-4 mx-auto">
        {/* Welcome Header */}
        <div className="mb-12">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center justify-center w-16 h-16 bg-emerald-900/50 rounded-2xl">
              <User className="w-9 h-9 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-5xl font-bold tracking-tight text-white">
                Welcome back, {user.first_name || user.name || 'User'}
              </h1>
              <p className="mt-1 text-xl text-gray-400 capitalize">
                {user.role ? user.role.replace('_', ' ') : ''} Dashboard
              </p>
            </div>
          </div>
        </div>

        {/* Common Dashboard Sections for All Users */}

        {/* Recent Activities & Notifications */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="p-8 bg-gray-900 border border-gray-700 lg:col-span-7 rounded-3xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="flex items-center gap-3 text-2xl font-semibold">
                <Bell className="w-6 h-6 text-emerald-400" />
                Recent Activities & Notifications
              </h3>
              <span className="text-sm cursor-pointer text-emerald-400 hover:underline">Mark all read</span>
            </div>
            <div className="space-y-4">
              {recentActivities.map((act) => (
                <div key={act.id} className="flex gap-4 p-5 border border-gray-800 bg-gray-950/60 rounded-2xl">
                  <div className="mt-1">
                    <Clock className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-200">{act.message}</p>
                    <p className="mt-1 text-xs text-gray-500">{act.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Calendar Trends & Monthly Countdown */}
          <div className="space-y-8 lg:col-span-5">
            <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
              <div className="flex items-center gap-3 mb-6">
                <Calendar className="w-6 h-6 text-purple-400" />
                <h3 className="text-2xl font-semibold">Calendar Trends</h3>
              </div>
              <div className="flex items-center justify-center h-64 border border-gray-700 border-dashed rounded-2xl">
                <p className="text-center text-gray-500">
                  Monthly Attendance / Leave Trends<br />
                  <span className="text-xs">(Calendar component or chart goes here)</span>
                </p>
              </div>
            </div>

            <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
              <div className="flex items-center gap-3 mb-6">
                <TrendingUp className="w-6 h-6 text-amber-400" />
                <h3 className="text-2xl font-semibold">Monthly Countdown</h3>
              </div>
              <div className="py-10 text-center">
                <p className="text-6xl font-bold text-amber-400">14</p>
                <p className="mt-2 text-gray-400">Days until next payroll / advance window</p>
              </div>
            </div>
          </div>
        </div>

        {/* Theme Change Note */}
        <div className="flex items-center gap-4 p-6 mt-12 border border-gray-700 bg-gray-900/50 rounded-3xl">
          <Moon className="w-6 h-6 text-gray-400" />
          <div>
            <p className="font-medium">Theme Change</p>
            <p className="text-sm text-gray-400">Dark mode is currently active. Theme switcher will be added soon.</p>
          </div>
        </div>

        {/* Quick Info Cards */}
        <div className="grid grid-cols-1 gap-6 mt-12 md:grid-cols-3">
          <div className="p-6 bg-gray-900 border border-gray-700 rounded-2xl">
            <p className="text-sm text-gray-400">Current Role</p>
            <p className="mt-2 text-2xl font-semibold capitalize">
              {user.role?.replace('_', ' ') || 'Staff'}
            </p>
          </div>
          <div className="p-6 bg-gray-900 border border-gray-700 rounded-2xl">
            <p className="text-sm text-gray-400">User ID</p>
            <p className="mt-2 font-mono text-2xl font-semibold">
              {user.user_id || user.id}
            </p>
          </div>
          <div className="p-6 bg-gray-900 border border-gray-700 rounded-2xl">
            <p className="text-sm text-gray-400">Email</p>
            <p className="mt-2 text-lg font-medium break-all">
              {user.email}
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;