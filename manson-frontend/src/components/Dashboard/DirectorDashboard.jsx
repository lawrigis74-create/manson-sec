// src/components/Dashboard/DirectorDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Users, UserCheck, AlertTriangle, Shield, Award,
  PlusCircle, ListChecks, RefreshCw,
} from 'lucide-react';
import KpiCard from './widgets/KpiCard';

const BASE_URL = 'http://localhost:5001/api';

const DirectorDashboard = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats]                     = useState(null);
  const [recentIncidents, setRecentIncidents] = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [refreshing, setRefreshing]           = useState(false);
  const [lastUpdated, setLastUpdated]         = useState(null);
  const [errors, setErrors]                   = useState({ stats: null, incidents: null });

  // ── Fetch Director Stats ─────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/dashboard/director-stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();
      if (result.success && result.data) {
        setStats(result.data);
        setErrors(prev => ({ ...prev, stats: null }));
      } else {
        throw new Error('API returned no usable data');
      }
    } catch (err) {
      console.error('Stats fetch error:', err);
      setErrors(prev => ({ ...prev, stats: err.message }));
    }
  }, [token]);

  // ── Fetch Recent Incidents ───────────────────────────────────────────────
  const fetchRecentIncidents = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/dashboard/recent-incidents?limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();
      if (result.success) {
        setRecentIncidents(result.data || []);
        setErrors(prev => ({ ...prev, incidents: null }));
      }
    } catch (err) {
      console.error('Incidents fetch error:', err);
      setErrors(prev => ({ ...prev, incidents: err.message }));
    }
  }, [token]);

  // ── Load all + auto-refresh every 2 minutes ──────────────────────────────
  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    await Promise.all([fetchStats(), fetchRecentIncidents()]);
    setLastUpdated(new Date());
    setLoading(false);
    setRefreshing(false);
  }, [fetchStats, fetchRecentIncidents]);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    loadAll();
    const interval = setInterval(() => loadAll(true), 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [token, loadAll]);

  const handleGenerateReport = () => {
    alert('📄 Generating Full Executive Report…\n\nThis feature will download a PDF in production.');
  };

  const quickActions = [
    { label: 'Assign Staff',        path: '/assign',       icon: PlusCircle,    bg: 'bg-emerald-600' },
    { label: 'Current Deployments', path: '/assignments',  icon: ListChecks,    bg: 'bg-emerald-600' },
    { label: 'User Management',     path: '/user-list',    icon: Users,         bg: 'bg-blue-600'    },
    { label: 'Pending Approvals',   path: '/hrapprovals',  icon: Award,         bg: 'bg-amber-500',
      badge: stats?.pendingApprovals > 0 ? stats.pendingApprovals : null },
    { label: 'Incident Reports',    path: '/incidents',    icon: AlertTriangle, bg: 'bg-red-600',
      badge: stats?.incidentsToday > 0 ? stats.incidentsToday : null },
    { label: 'Shift Roster',        path: '/shift-roster', icon: UserCheck,     bg: 'bg-purple-600'  },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh] bg-[#f6f8f7]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 border-green-600 rounded-full border-t-transparent animate-spin" />
          <p className="font-medium text-green-800">Loading Executive Dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6 lg:p-10">

      {/* ── Header ── */}
      <div className="flex flex-col justify-between mb-10 md:flex-row md:items-start">
        <div>
          <h1 className="text-4xl font-bold text-green-900">
            Hello, {user?.first_name || 'Director'} 👋
          </h1>
          <p className="mt-1 text-lg text-gray-600">Executive Overview • Manson Security</p>
          {(errors.stats || errors.incidents) && (
            <p className="mt-1 text-xs text-amber-600">
              ⚠ Some data could not be loaded.{' '}
              <button onClick={() => loadAll(true)} className="underline hover:text-amber-800">
                Retry
              </button>
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 mt-3 md:mt-0">
          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            title="Refresh data"
            className="p-2 text-gray-500 transition bg-white border border-gray-200 rounded-xl hover:text-green-700 hover:border-green-300 disabled:opacity-50"
          >
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <div className="text-right">
            <p className="font-medium text-gray-500">
              {new Date().toLocaleDateString('en-GB', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
              })}
            </p>
            {lastUpdated && (
              <p className="text-xs text-gray-400">
                Last updated: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 gap-6 mb-10 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Staff"
          value={stats?.totalStaff ?? '—'}
          icon={Users}
          color="emerald"
          trend={12}
          subtitle="+12 this month"
        />
        <KpiCard
          title="Currently Deployed"
          value={stats?.activeGuards ?? '—'}
          icon={UserCheck}
          color="emerald"
          trend={8}
          subtitle="On Duty Today"
        />
        <KpiCard
          title="Available Staff"
          value={stats?.availableStaff ?? '—'}
          icon={Shield}
          color="amber"
          subtitle="Ready for Deployment"
        />
        <KpiCard
          title="Incidents Today"
          value={stats?.incidentsToday ?? '—'}
          icon={AlertTriangle}
          color="red"
          subtitle="High Priority"
        />
      </div>

      {/* ── Company Overview ── */}
      <div className="p-8 mb-10 bg-white border border-gray-100 shadow-sm rounded-3xl">
        <div className="flex flex-col justify-between mb-8 md:flex-row md:items-center">
          <h2 className="text-2xl font-semibold text-green-900">Company Overview</h2>
          <button
            onClick={handleGenerateReport}
            className="px-8 py-3 mt-4 font-medium text-white transition bg-green-700 md:mt-0 hover:bg-green-800 rounded-2xl active:scale-95"
          >
            📊 Generate Full Report
          </button>
        </div>

        <div className="grid grid-cols-2 gap-8 text-center md:grid-cols-4">
          <div>
            <p className="text-5xl font-bold text-green-700">
              {stats?.complianceRate != null ? `${stats.complianceRate}%` : '—'}
            </p>
            <p className="mt-2 text-gray-600">Compliance Rate</p>
          </div>
          <div>
            <p className="text-4xl font-bold text-green-800">
              KSh {(stats?.totalAdvances ?? 0).toLocaleString()}
            </p>
            <p className="mt-2 text-gray-600">Advances This Month</p>
          </div>
          <div>
            <p className="text-5xl font-bold text-amber-600">
              {stats?.shiftsRunning ?? '—'}
            </p>
            <p className="mt-2 text-gray-600">Shifts Running</p>
          </div>
          <div>
            <p className="text-5xl font-bold text-purple-600">
              {stats?.pendingPayrolls ?? '—'}
            </p>
            <p className="mt-2 text-gray-600">Pending Payrolls</p>
          </div>
        </div>

        {((stats?.onLeave ?? 0) > 0 || (stats?.pendingApprovals ?? 0) > 0) && (
          <div className="grid grid-cols-2 gap-8 pt-6 mt-6 text-center border-t border-gray-100 md:grid-cols-4">
            <div>
              <p className="text-3xl font-bold text-blue-600">{stats.onLeave}</p>
              <p className="mt-1 text-gray-600">On Leave Today</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-amber-600">{stats.pendingApprovals}</p>
              <p className="mt-1 text-gray-600">Pending HR Approvals</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Quick Actions & Recent Incidents ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Quick Actions */}
        <div className="p-8 bg-white border border-gray-100 shadow-sm lg:col-span-2 rounded-3xl">
          <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-900">
            <Award className="text-amber-600" /> Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => navigate(action.path)}
                className="relative flex flex-col items-center justify-center gap-4 p-6 transition-all border border-gray-100 bg-gray-50 hover:bg-white hover:border-green-200 rounded-3xl group"
              >
                {action.badge && (
                  <span className="absolute top-3 right-3 min-w-[22px] h-[22px] px-1.5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {action.badge}
                  </span>
                )}
                <div
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform ${action.bg}`}
                >
                  <action.icon size={32} />
                </div>
                <span className="font-semibold text-center text-green-900">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Incidents */}
        <div className="p-8 bg-white border border-gray-100 shadow-sm rounded-3xl">
          <h2 className="flex items-center gap-2 mb-6 text-2xl font-semibold text-green-900">
            <AlertTriangle className="text-red-600" /> Recent Incidents
          </h2>

          <div className="space-y-4">
            {recentIncidents.length > 0 ? (
              recentIncidents.map((incident) => (
                <div
                  key={incident.id}
                  onClick={() => navigate('/incidents')}
                  className="flex gap-4 p-4 transition border border-gray-100 cursor-pointer bg-gray-50 rounded-2xl hover:bg-gray-100"
                >
                  <div
                    className={`flex-shrink-0 w-3 h-3 mt-1.5 rounded-full ${
                      incident.status === 'resolved'    ? 'bg-green-500' :
                      incident.status === 'in_progress' ? 'bg-amber-500' :
                      'bg-red-500'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-green-900 truncate">
                      {incident.title || incident.type || 'Incident'}
                    </p>
                    <p className="text-sm text-gray-600 truncate">{incident.location}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-xs text-gray-500">{incident.time || incident.created_at}</p>
                      {incident.status && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          incident.status === 'resolved'    ? 'bg-green-100 text-green-700' :
                          incident.status === 'in_progress' ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {incident.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center py-12 text-center">
                <AlertTriangle size={32} className="mb-3 text-gray-300" />
                <p className="text-gray-500">No recent incidents reported</p>
                <p className="mt-1 text-xs text-gray-400">All clear ✓</p>
              </div>
            )}
          </div>

          {recentIncidents.length > 0 && (
            <button
              onClick={() => navigate('/incidents')}
              className="w-full py-2 mt-4 text-sm font-medium text-green-700 transition border border-green-200 rounded-xl hover:bg-green-50"
            >
              View all incidents →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DirectorDashboard;
