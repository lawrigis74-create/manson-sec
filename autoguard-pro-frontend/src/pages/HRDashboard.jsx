// src/pages/HRDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hrApi } from '../config/api';
import {
  Users, UserPlus, Clock, ShieldCheck,
  AlertCircle, BarChart3, LogOut, ArrowRight,
  DollarSign, Calendar, TrendingUp
} from 'lucide-react';

const HRDashboard = () => {
  const { user, isLoading, isAuthenticated, logout, token } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalStaff: 0,
    pendingApprovals: 0,
    newThisMonth: 0,
    activeToday: 0,
    recentRegistrations: 0
  });

  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Redirect non-HR users
  useEffect(() => {
    if (!isLoading && (!user || user.role?.toLowerCase() !== 'hr')) {
      navigate('/dashboard');
    }
  }, [user, isLoading, navigate]);

  // Fetch real HR data
  useEffect(() => {
    const fetchHRData = async () => {
      if (!token) {
        setError("No authentication token found. Please log in again.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [statsData, activityData] = await Promise.all([
          hrApi.getStats(token),
          hrApi.getRecentActivity(token)
        ]);

        setStats({
          totalStaff: statsData.totalStaff || 0,
          pendingApprovals: statsData.pendingApprovals || 0,
          newThisMonth: statsData.newThisMonth || 0,
          activeToday: statsData.activeToday || 0,
          recentRegistrations: statsData.recentRegistrations || 0,
        });

        setRecentActivity(activityData.map(item => ({
          ...item,
          icon: item.status === 'pending' ? UserPlus :
                item.status === 'approved' ? ShieldCheck : Users
        })));

      } catch (err) {
        console.error('Error fetching HR dashboard data:', err);
        
        // Improved error message
        if (err.message.includes('404')) {
          setError("HR API endpoints not found. Please create the backend routes /api/hr/stats and /api/hr/recent-activity first.");
        } else {
          setError(err.message || 'Failed to load HR dashboard data. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    };

    if (isAuthenticated && user?.role?.toLowerCase() === 'hr') {
      fetchHRData();
    } else {
      setLoading(false);
    }
  }, [token, isAuthenticated, user]);

  const hrActions = [
    {
      title: 'Pending Approvals',
      icon: ShieldCheck,
      path: '/hr/approvals',
      color: 'from-amber-600 to-amber-500',
      description: 'Review and approve new team members'
    },
    {
      title: 'Staff Directory',
      icon: Users,
      path: '/hr/staff',
      color: 'from-blue-600 to-blue-500',
      description: 'View and manage employee records'
    },
    {
      title: 'HR Reports',
      icon: BarChart3,
      path: '/hr/reports',
      color: 'from-purple-600 to-purple-500',
      description: 'Staff statistics & onboarding trends'
    }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading HR Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role?.toLowerCase() !== 'hr') {
    return null;
  }

  return (
    <div className="min-h-screen pb-20 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="px-4 py-8 mx-auto max-w-7xl sm:px-6 lg:px-8 lg:py-12">
        
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-6 mb-10 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-4xl font-bold text-transparent md:text-5xl bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text">
              HR Control Panel
            </h1>
            <p className="mt-2 text-lg text-gray-400">
              Welcome back, <span className="font-medium text-emerald-300">
                {user.first_name || 'HR Manager'}
              </span>
            </p>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 px-6 py-3 text-red-300 transition-all duration-200 border bg-red-900/40 hover:bg-red-900/60 border-red-800/50 rounded-xl hover:text-red-200"
          >
            <LogOut size={18} /> Logout
          </button>
        </div>

        {/* Quick Action Buttons */}
        <div className="grid grid-cols-1 gap-6 mb-12 md:grid-cols-2">
          <button
            onClick={() => navigate('/register')}
            className="group relative inline-flex items-center justify-center gap-4 px-12 py-7 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 rounded-3xl text-white font-bold text-2xl shadow-2xl shadow-emerald-900/50 hover:shadow-emerald-700/70 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 overflow-hidden"
          >
            <UserPlus className="w-10 h-10 transition-transform duration-300 group-hover:rotate-12" />
            <span>Register New Staff Member</span>
            <ArrowRight className="transition-transform duration-300 h-7 w-7 group-hover:translate-x-2" />
          </button>

          <button
            onClick={() => navigate('/advance')}
            className="group relative inline-flex items-center justify-center gap-4 px-12 py-7 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 rounded-3xl text-white font-bold text-2xl shadow-2xl shadow-blue-900/50 hover:shadow-blue-700/70 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 overflow-hidden"
          >
            <DollarSign className="w-10 h-10 transition-transform duration-300 group-hover:rotate-12" />
            <span>Staff Advance Request System</span>
            <ArrowRight className="transition-transform duration-300 h-7 w-7 group-hover:translate-x-2" />
          </button>
        </div>

        {/* Error Message - More informative */}
        {error && (
          <div className="flex items-center gap-4 p-6 mb-10 text-red-200 border bg-red-950/60 border-red-800/60 rounded-2xl">
            <AlertCircle size={28} className="flex-shrink-0" />
            <div>
              <p className="text-lg font-medium">{error}</p>
              <p className="mt-2 text-sm text-red-300">
                Backend routes <code className="px-1 rounded bg-red-900/50">/api/hr/stats</code> and 
                <code className="px-1 rounded bg-red-900/50">/api/hr/recent-activity</code> need to be created.
              </p>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-6 mb-14 md:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Total Staff", value: stats.totalStaff, icon: Users, color: "emerald" },
            { label: "Pending Approvals", value: stats.pendingApprovals, icon: ShieldCheck, color: "amber" },
            { label: "New This Month", value: stats.newThisMonth, icon: TrendingUp, color: "blue" },
            { label: "Active Today", value: stats.activeToday, icon: Clock, color: "teal" },
            { label: "Recent Registrations", value: stats.recentRegistrations, icon: Calendar, color: "purple" },
          ].map((item, index) => (
            <div key={index} className="p-6 border border-gray-700 bg-gray-900/70 rounded-3xl">
              <div className="flex items-center justify-between mb-4">
                <item.icon className={`w-8 h-8 text-${item.color}-400`} />
                <span className={`text-xs font-medium text-${item.color}-400`}>NOW</span>
              </div>
              <p className="text-4xl font-bold">{item.value}</p>
              <p className="mt-1 text-sm text-gray-400">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-1 gap-6 mb-14 md:grid-cols-3">
          {hrActions.map((action, i) => (
            <button
              key={i}
              onClick={() => navigate(action.path)}
              className={`group relative bg-gradient-to-br ${action.color} rounded-3xl p-8 text-center overflow-hidden shadow-xl shadow-black/30 hover:shadow-2xl hover:shadow-black/50 transition-all duration-300 hover:-translate-y-1`}
            >
              <div className="absolute inset-0 transition-opacity duration-300 opacity-0 bg-black/10 group-hover:opacity-100" />
              <action.icon className="w-16 h-16 mx-auto mb-6 transition-transform duration-300 text-white/90 group-hover:scale-110" />
              <h3 className="mb-3 text-2xl font-bold text-white">{action.title}</h3>
              <p className="text-sm text-white/80">{action.description}</p>
            </button>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="p-8 border border-gray-700 bg-gray-900/70 rounded-3xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="flex items-center gap-3 text-2xl font-semibold">
              <Clock className="w-6 h-6 text-emerald-400" />
              Recent Activity
            </h3>
            <button className="text-sm transition-colors text-emerald-400 hover:text-emerald-300">View All</button>
          </div>

          <div className="space-y-4">
            {recentActivity.length === 0 ? (
              <p className="py-12 text-center text-gray-500">
                {error ? "Unable to load activity due to API error." : "No recent activity yet."}
              </p>
            ) : (
              recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 p-4 border border-gray-800 bg-gray-950/50 rounded-2xl">
                  <div className="mt-1">
                    <activity.icon className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-200">{activity.message}</p>
                    <p className="mt-1 text-xs text-gray-500">{activity.time}</p>
                  </div>
                  <span className={`text-xs px-3 py-1 rounded-full capitalize ${
                    activity.status === 'approved' 
                      ? 'bg-emerald-900/50 text-emerald-400' 
                      : 'bg-amber-900/50 text-amber-400'
                  }`}>
                    {activity.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default HRDashboard;