// src/pages/SupervisorDashboard.jsx
import React, { useState, useEffect } from 'react';
import { 
  Users, MapPin, AlertTriangle, Clock, 
  ShieldCheck, Eye, PlayCircle 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';

const SupervisorDashboard = () => {
  const { user, token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({
    guardsOnDuty: 0,
    activePatrols: 0,
    pendingIncidents: 0,
    completedShifts: 0,
  });

  const [activeGuards, setActiveGuards] = useState([]);
  const [recentIncidents, setRecentIncidents] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!token) {
        setError("Authentication required");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [statsRes, guardsRes, incidentsRes] = await Promise.all([
          // Main Stats
          axios.get('/api/dashboard/supervisor', {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: null })),

          // Active Guards
          axios.get('/api/shifts/active-guards', {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: [] })),

          // Recent Incidents
          axios.get('/api/incidents/recent?limit=5', {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: [] })),
        ]);

        // Set Stats
        if (statsRes?.data?.success) {
          setStats({
            guardsOnDuty: statsRes.data.guardsOnDuty || 0,
            activePatrols: statsRes.data.activePatrols || 0,
            pendingIncidents: statsRes.data.pendingIncidents || 0,
            completedShifts: statsRes.data.completedShifts || 0,
          });
        }

        // Set Active Guards
        if (guardsRes?.data) {
          setActiveGuards(Array.isArray(guardsRes.data) ? guardsRes.data : []);
        }

        // Set Recent Incidents
        if (incidentsRes?.data) {
          setRecentIncidents(Array.isArray(incidentsRes.data) ? incidentsRes.data : []);
        }

      } catch (err) {
        console.error("Dashboard fetch error:", err);
        setError("Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  const quickActions = [
    { label: "Start New Patrol", icon: PlayCircle, path: "/supervisor-patrol" },
    { label: "View All Guards", icon: Users, path: "/shift-roster" },
    { label: "Submit OB Report", icon: ShieldCheck, path: "/Ob" },
    { label: "Live Tracking", icon: MapPin, path: "/geolocation" },
  ];

  const StatCard = ({ title, value, icon: Icon, subtext, accent = "green" }) => (
    <div className="p-6 transition-all bg-white border border-green-100 shadow-sm rounded-3xl hover:shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-green-600">{title}</p>
          <p className="mt-4 text-5xl font-bold text-green-800">{value}</p>
        </div>
        <div className={`p-4 rounded-2xl ${accent === 'red' ? 'bg-red-100' : 'bg-green-100'}`}>
          <Icon size={32} className={accent === 'red' ? 'text-red-600' : 'text-green-700'} />
        </div>
      </div>
      <p className={`mt-4 text-sm ${accent === 'red' ? 'text-red-600' : 'text-green-600'}`}>
        {subtext}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      <div className="p-6 mx-auto max-w-7xl md:p-8">
        
        {/* Header */}
        <div className="flex flex-col justify-between mb-10 md:flex-row md:items-center">
          <div>
            <h1 className="text-4xl font-bold text-green-800">Supervisor Dashboard</h1>
            <p className="mt-2 text-lg text-green-700">
              Welcome back, {user?.first_name || user?.full_name || 'Supervisor'} • {new Date().toLocaleDateString('en-GB')}
            </p>
          </div>

          <button
            onClick={() => window.location.href = '/supervisor-patrol'}
            className="flex items-center gap-3 px-8 py-4 mt-4 font-semibold text-white transition-all bg-green-700 shadow-lg md:mt-0 hover:bg-green-800 rounded-2xl shadow-green-700/30"
          >
            <Eye size={22} />
            Patrol Management
          </button>
        </div>

        {error && (
          <div className="flex items-center justify-between px-6 py-4 mb-8 text-red-700 border border-red-200 bg-red-50 rounded-2xl">
            <span>{error}</span>
            <button 
              onClick={() => window.location.reload()} 
              className="text-sm font-medium underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-6 mb-10 md:grid-cols-2 lg:grid-cols-4">
          <StatCard 
            title="Guards on Duty" 
            value={stats.guardsOnDuty} 
            icon={Users} 
            subtext="↑ 3 from yesterday" 
          />
          <StatCard 
            title="Active Patrols" 
            value={stats.activePatrols} 
            icon={MapPin} 
            subtext="On schedule today" 
          />
          <StatCard 
            title="Pending Incidents" 
            value={stats.pendingIncidents} 
            icon={AlertTriangle} 
            subtext="Requires attention" 
            accent="red" 
          />
          <StatCard 
            title="Shifts Completed" 
            value={stats.completedShifts} 
            icon={Clock} 
            subtext="Today" 
          />
        </div>

        {/* Active Guards & Recent Incidents */}
        <div className="grid grid-cols-1 gap-6 mb-10 lg:grid-cols-12">
          
          {/* Active Guards */}
          <div className="p-6 bg-white border border-green-100 shadow-sm lg:col-span-7 rounded-3xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="flex items-center gap-3 text-2xl font-semibold text-green-800">
                👥 Active Guards
              </h2>
              <button 
                onClick={() => window.location.href = '/shift-roster'}
                className="font-medium text-green-700 hover:text-green-800"
              >
                View Full Roster →
              </button>
            </div>

            {loading ? (
              <div className="py-20 text-center text-green-600">Loading active guards...</div>
            ) : activeGuards.length > 0 ? (
              <div className="space-y-4">
                {activeGuards.map((guard) => (
                  <div key={guard.id || guard.user_id || guard.staff_id} 
                       className="flex items-center justify-between bg-[#f8faf8] p-5 rounded-2xl border border-green-100 hover:border-green-200 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-2xl">
                        <ShieldCheck size={28} className="text-green-700" />
                      </div>
                      <div>
                        <p className="font-semibold text-green-800">
                          {guard.full_name || guard.name || 'Unknown Guard'}
                        </p>
                        <p className="text-sm text-green-600">
                          {guard.post || guard.location || guard.site_name || 'Assigned Post'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-5 py-2 text-sm font-medium text-green-700 bg-green-100 rounded-full">
                        {guard.status || 'On Duty'}
                      </span>
                      <p className="mt-2 text-xs text-green-500">
                        {guard.lastReport || guard.updated_at ? new Date(guard.updated_at).toLocaleTimeString() : 'Recently updated'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center text-green-600">
                No active guards at the moment
              </div>
            )}
          </div>

          {/* Recent Incidents */}
          <div className="p-6 bg-white border border-green-100 shadow-sm lg:col-span-5 rounded-3xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-800">
              <AlertTriangle className="text-red-600" /> Recent Incidents
            </h2>

            {loading ? (
              <div className="py-20 text-center text-green-600">Loading incidents...</div>
            ) : recentIncidents.length > 0 ? (
              <div className="space-y-4">
                {recentIncidents.map((inc, idx) => (
                  <div key={inc.id || idx} className="p-5 bg-[#f8faf8] rounded-2xl border-l-4 border-red-500">
                    <div className="flex justify-between">
                      <p className="font-medium text-green-800">
                        {inc.title || inc.type || 'Incident Report'}
                      </p>
                      <span className="text-xs text-green-500">
                        {inc.time || (inc.created_at ? new Date(inc.created_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '')}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-green-600">{inc.location || inc.site || 'No location specified'}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center text-green-600">
                No recent incidents reported
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="mb-5 text-2xl font-semibold text-green-800">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {quickActions.map((action, i) => (
              <button
                key={i}
                onClick={() => window.location.href = action.path}
                className="p-6 text-left transition-all bg-white border border-green-100 group hover:border-green-300 rounded-3xl hover:shadow"
              >
                <div className="flex items-center justify-center mb-5 transition-transform bg-green-100 w-14 h-14 rounded-2xl group-hover:scale-110">
                  <action.icon size={32} className="text-green-700" />
                </div>
                <p className="text-lg font-semibold text-green-800">{action.label}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupervisorDashboard;