import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, AlertTriangle, MapPin, TrendingUp, 
  Clock, Award, Target, DollarSign, Building2 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';

const ManagerDashboard = () => {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase() || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({
    activeGuards: 0,
    totalSites: 0,
    incidentsToday: 0,
    completionRate: 0,
    revenue: 0,
    pendingApprovals: 0
  });

  const [recentIncidents, setRecentIncidents] = useState([]);
  const [topPerformers, setTopPerformers] = useState([]);
  const [activePatrols, setActivePatrols] = useState([]);

  const isGeneralManager = ['general_manager', 'director'].includes(role);
  const isSalesMarketing = ['sales', 'marketing', 'sales and marketing'].includes(role);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const [statsRes, incidentsRes, performersRes, patrolsRes] = await Promise.allSettled([
        axios.get('/api/dashboard/manager-stats', config),
        axios.get('/api/dashboard/incidents/recent', config),
        axios.get('/api/dashboard/performance/top-performers', config),
        axios.get('/api/dashboard/patrols/active', config)
      ]);

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (incidentsRes.status === 'fulfilled') setRecentIncidents(incidentsRes.value.data || []);
      if (performersRes.status === 'fulfilled') setTopPerformers(performersRes.value.data || []);
      if (patrolsRes.status === 'fulfilled') setActivePatrols(patrolsRes.value.data || []);

    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError("Some dashboard data could not be loaded. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center text-green-800 text-xl">
        Loading Manager Dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] p-8 text-green-800">
      {/* Header */}
      <div className="flex items-start justify-between mb-10">
        <div>
          <h1 className="text-4xl font-bold text-green-900">Manager Dashboard</h1>
          <p className="mt-1 text-lg text-green-700">
            Welcome back, {user?.first_name || user?.surname || 'Manager'} •{' '}
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        
        <div className="flex gap-4">
          <button className="flex items-center gap-2 px-6 py-3 font-medium text-white transition-all bg-green-700 hover:bg-green-800 rounded-2xl">
            <Clock size={20} />
            Generate Report
          </button>
          <button className="flex items-center gap-2 px-6 py-3 font-medium transition-all border border-green-700 hover:bg-green-100 rounded-2xl">
            <Target size={20} />
            Quick Actions
          </button>
        </div>
      </div>

      {error && (
        <div className="px-6 py-3 mb-6 border bg-amber-100 border-amber-400 text-amber-800 rounded-2xl">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={UserCheck} label="Active Guards" value={stats.activeGuards} trend="+12 today" color="green" />
        <StatCard icon={Building2} label="Sites Covered" value={stats.totalSites} trend="All operational" color="green" />
        <StatCard icon={AlertTriangle} label="Incidents Today" value={stats.incidentsToday} trend="Today" color="orange" />
        <StatCard icon={TrendingUp} label="Patrol Completion" value={`${stats.completionRate}%`} trend="This week" color="green" />

        {(isGeneralManager || isSalesMarketing) && (
          <StatCard 
            icon={DollarSign} 
            label="Revenue This Month" 
            value={`KSh ${(stats.revenue / 1000000).toFixed(1)}M`} 
            trend="+18%" 
            color="green" 
          />
        )}

        {isGeneralManager && (
          <StatCard 
            icon={Users} 
            label="Pending Approvals" 
            value={stats.pendingApprovals} 
            trend="Requires attention" 
            color="amber" 
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Patrols */}
        <div className="p-8 bg-white border border-gray-100 shadow-sm lg:col-span-5 rounded-3xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="flex items-center gap-3 text-2xl font-semibold text-green-900">
              <MapPin className="text-green-600" size={28} /> Live Patrols
            </h3>
            <span className="text-sm bg-green-100 text-green-700 px-4 py-1.5 rounded-full font-medium">
              {activePatrols.length} Active
            </span>
          </div>

          <div className="space-y-5">
            {activePatrols.length > 0 ? (
              activePatrols.map((p, i) => (
                <div key={i} className="flex justify-between bg-[#f8faf8] p-5 rounded-2xl border border-gray-100">
                  <div>
                    <p className="font-semibold text-green-900">{p.team}</p>
                    <p className="text-sm text-green-600">{p.site || 'N/A'}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-green-700">{p.progress || 0}%</div>
                    <div className="h-2 mt-2 overflow-hidden bg-gray-200 rounded-full w-28">
                      <div className="h-full bg-green-600 rounded-full" style={{ width: `${p.progress || 0}%` }} />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-12 text-center text-green-600">No active patrols right now</p>
            )}
          </div>
        </div>

        {/* Recent Incidents */}
        <div className="p-8 bg-white border border-gray-100 shadow-sm lg:col-span-7 rounded-3xl">
          <h3 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-900">
            <AlertTriangle className="text-orange-600" size={28} /> Recent Incidents
          </h3>
          
          <div className="space-y-4">
            {recentIncidents.length > 0 ? (
              recentIncidents.map((inc, i) => (
                <div key={inc.id || i} className="flex items-center gap-5 bg-[#f8faf8] p-5 rounded-2xl">
                  <div className={`w-4 h-4 rounded-full flex-shrink-0 
                    ${inc.severity?.toLowerCase() === 'high' ? 'bg-red-500' : 
                      inc.severity?.toLowerCase() === 'medium' ? 'bg-orange-500' : 'bg-yellow-500'}`} 
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-green-900">
                      {inc.location || inc.site || 'Unknown Location'}
                    </p>
                    <p className="text-sm text-green-600">
                      {inc.incident_type || inc.type}
                    </p>
                  </div>
                  <div className="text-sm text-green-600 whitespace-nowrap">{inc.time}</div>
                  <button className="px-5 py-2.5 text-sm border border-green-700 hover:bg-green-50 rounded-xl transition-all">
                    View
                  </button>
                </div>
              ))
            ) : (
              <p className="py-12 text-center text-green-600">No incidents reported today</p>
            )}
          </div>
        </div>

        {/* Top Performers */}
        <div className="p-8 bg-white border border-gray-100 shadow-sm lg:col-span-12 rounded-3xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="flex items-center gap-3 text-2xl font-semibold text-green-900">
              <Award className="text-amber-600" size={28} /> Top Performers This Week
            </h3>
            <button className="font-medium text-green-700 hover:text-green-900">View All →</button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {topPerformers.length > 0 ? (
              topPerformers.map((person, i) => (
                <div key={i} className="bg-[#f8faf8] rounded-2xl p-6 flex items-center gap-5">
                  <div className="flex items-center justify-center text-xl font-bold text-white w-14 h-14 bg-gradient-to-br from-green-600 to-emerald-700 rounded-2xl">
                    {person.name?.split(' ').map(n => n[0]).join('') || '??'}
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-semibold text-green-900">{person.name}</p>
                    <p className="text-green-600">
                      {person.role || 'Staff'} • {person.site || 'N/A'}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-green-700">{person.score}</div>
                    <div className="text-xs text-green-600">Score</div>
                  </div>
                </div>
              ))
            ) : (
              <p className="col-span-3 py-12 text-center text-green-600">No performance data available</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-8 mt-8 bg-white border border-gray-100 shadow-sm rounded-3xl">
        <h3 className="mb-6 text-2xl font-semibold text-green-900">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <ActionButton label="Assign Patrols" icon={MapPin} />
          <ActionButton label="Review Incidents" icon={AlertTriangle} />
          <ActionButton label="Approve Advances" icon={DollarSign} />
          {isSalesMarketing && <ActionButton label="New Client Onboarding" icon={Building2} />}
          {isGeneralManager && <ActionButton label="Generate Payroll" icon={DollarSign} />}
        </div>
      </div>
    </div>
  );
};

// Reusable Components
const StatCard = ({ icon: Icon, label, value, trend, color }) => (
  <div className="p-8 transition-all bg-white border border-gray-100 shadow-sm rounded-3xl hover:shadow-md">
    <div className="flex items-start justify-between">
      <div className={`p-4 rounded-2xl bg-${color}-100 text-${color}-700`}>
        <Icon size={32} />
      </div>
      <span className={`text-sm font-medium text-${color}-600`}>{trend}</span>
    </div>
    <div className="mt-8">
      <p className="text-5xl font-bold tracking-tighter text-green-900">{value}</p>
      <p className="mt-2 text-lg text-green-600">{label}</p>
    </div>
  </div>
);

const ActionButton = ({ label, icon: Icon }) => (
  <button className="flex flex-col items-center justify-center gap-4 p-10 bg-[#f8faf8] hover:bg-green-50 border border-gray-100 hover:border-green-600 rounded-3xl transition-all group">
    <div className="p-5 transition-colors bg-white rounded-2xl group-hover:bg-green-100">
      <Icon size={32} className="text-green-700" />
    </div>
    <span className="font-semibold text-center text-green-800">{label}</span>
  </button>
);

export default ManagerDashboard;