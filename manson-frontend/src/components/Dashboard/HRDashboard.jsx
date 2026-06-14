// src/pages/HRDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Users, UserPlus, Clock, Award, TrendingUp, 
  AlertCircle, CheckCircle, DollarSign, FileText 
} from 'lucide-react';

const HRDashboard = () => {
  const { user, token } = useAuth();
  
  const [stats, setStats] = useState({});
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const API_BASE = 'http://localhost:5001'; // ← Change to your backend port

  // Fetch Real HR Data from Database
  const fetchHRData = async () => {
    try {
      
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE}/api/hr/dashboard`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      if (!response.ok) throw new Error('Failed to fetch HR data');

      const result = await response.json();

      if (result.success) {
        setStats(result.stats || {});
        setPendingApprovals(result.pendingApprovals || []);
        setRecentActivity(result.recentActivity || []);
      }
    } catch (err) {
      console.error("HR Dashboard Error:", err);
      setError("Failed to load HR dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchHRData();
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
          <p className="text-green-800">Loading HR Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">
      <div className="px-6 py-8 mx-auto max-w-7xl">
        
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-20 h-20 bg-white border border-green-100 shadow rounded-3xl">
              <Users className="text-green-700 w-11 h-11" />
            </div>
            <div>
              <h1 className="text-5xl font-bold tracking-tight">HR Dashboard</h1>
              <p className="mt-1 text-2xl text-green-700">
                Welcome back, {user?.first_name || 'HR Manager'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 mb-8 text-red-700 border border-red-200 bg-red-50 rounded-2xl">
            {error}
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 gap-6 mb-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-3xl">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Staff</p>
                <p className="mt-2 text-4xl font-bold">{stats.totalStaff || 0}</p>
              </div>
              <Users className="w-10 h-10 text-green-600" />
            </div>
          </div>

          <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-3xl">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Approvals</p>
                <p className="mt-2 text-4xl font-bold text-amber-600">{stats.pendingApprovals || 0}</p>
              </div>
              <UserPlus className="w-10 h-10 text-amber-600" />
            </div>
          </div>

          <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-3xl">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Today</p>
                <p className="mt-2 text-4xl font-bold text-emerald-600">{stats.activeToday || 0}</p>
              </div>
              <CheckCircle className="w-10 h-10 text-emerald-600" />
            </div>
          </div>

          <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-3xl">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-gray-500">On Leave</p>
                <p className="mt-2 text-4xl font-bold">{stats.onLeave || 0}</p>
              </div>
              <Clock className="w-10 h-10 text-purple-600" />
            </div>
          </div>

<div className="p-6 bg-white border border-gray-100 shadow-sm rounded-3xl">
  <div className="flex items-start justify-between">
    <div>
      <p className="text-sm text-gray-500">Advances This Month</p>
      <p className="mt-2 text-4xl font-bold text-blue-600">
        KSh {stats.totalAdvances?.toLocaleString() || '0'}
      </p>
    </div>
    
    {/* Localized KSh Icon Badge */}
    <div className="flex items-center justify-center w-10 h-10 text-sm font-black tracking-tighter text-blue-600 border-2 border-blue-600 select-none rounded-xl bg-blue-50 shrink-0">
      KSh
    </div>
  </div>
</div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          
          {/* Pending Approvals */}
          <div className="p-8 bg-white border border-gray-100 shadow-sm lg:col-span-7 rounded-3xl">
            <div className="flex items-center justify-between mb-8">
              <h3 className="flex items-center gap-3 text-3xl font-semibold">
                <UserPlus className="w-7 h-7 text-amber-600" />
                Pending Approvals
              </h3>
              <button 
                onClick={() => window.location.href = '/hrapprovals'}
                className="font-medium text-green-600 hover:underline"
              >
                View All →
              </button>
            </div>

            <div className="space-y-4">
              {pendingApprovals.length > 0 ? (
                pendingApprovals.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-5 bg-gray-50 rounded-2xl">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-amber-100">
                        <Users className="w-6 h-6 text-amber-700" />
                      </div>
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-sm text-gray-600">{item.role} • {item.national_id}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">{item.applied_date}</p>
                      <span className="inline-block px-4 py-1 text-sm font-medium rounded-full bg-amber-100 text-amber-700">
                        Pending
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-12 text-center text-gray-500">No pending approvals at the moment.</p>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="p-8 bg-white border border-gray-100 shadow-sm lg:col-span-5 rounded-3xl">
            <h3 className="flex items-center gap-3 mb-8 text-3xl font-semibold">
              <Clock className="w-7 h-7" />
              Recent Activity
            </h3>
            <div className="space-y-5">
              {recentActivity.map((act, index) => (
                <div key={index} className="flex gap-4">
                  <div className="mt-1">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-800">{act.description}</p>
                    <p className="mt-1 text-xs text-gray-500">{act.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick HR Actions */}
        <div className="grid grid-cols-1 gap-6 mt-12 md:grid-cols-4">
          <button onClick={() => window.location.href = '/hrapprovals'} className="p-8 text-center transition bg-white border border-gray-100 shadow-sm rounded-3xl hover:shadow-md">
            <UserPlus className="w-12 h-12 mx-auto mb-4 text-amber-600" />
            <h4 className="text-lg font-semibold">Pending Approvals</h4>
          </button>

<button 
  onClick={() => window.location.href = '/advance'} 
  className="flex flex-col items-center justify-center w-full p-8 text-center transition bg-white border border-gray-100 shadow-sm rounded-3xl hover:shadow-md"
>
  {/* Localized KSh Action Button Icon */}
  <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 text-base font-black tracking-tighter text-blue-600 border-2 border-blue-600 select-none rounded-2xl bg-blue-50">
    KSh
  </div>
  
  <h4 className="text-lg font-semibold">Staff Advances</h4>
</button>

          <button onClick={() => window.location.href = '/reports'} className="p-8 text-center transition bg-white border border-gray-100 shadow-sm rounded-3xl hover:shadow-md">
            <FileText className="w-12 h-12 mx-auto mb-4 text-purple-600" />
            <h4 className="text-lg font-semibold">HR Reports</h4>
          </button>

          <button onClick={() => window.location.href = '/user-list'} className="p-8 text-center transition bg-white border border-gray-100 shadow-sm rounded-3xl hover:shadow-md">
            <Users className="w-12 h-12 mx-auto mb-4 text-green-600" />
            <h4 className="text-lg font-semibold">Manage Staff</h4>
          </button>
        </div>
      </div>
    </div>
  );
};

export default HRDashboard;