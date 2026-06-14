import React, { useState, useEffect, useCallback } from 'react';
import { 
  Shield, Users, Clock, AlertCircle, UserCheck, Building2, 
  Calendar, Eye, ClipboardList, RefreshCw, Search 
} from 'lucide-react';

const API_BASE = {
  contracts: '/api/contracts',
  guards: '/api/guards',
  incidents: '/api/incidents',
  shifts: '/api/shifts',
  visitors: '/api/visitors',
  applications: '/api/guard/applications',
};

const apiFetch = async (url) => {
  const token = localStorage.getItem('token');
  const res = await fetch(url, {
    headers: { 
      Authorization: `Bearer ${token}`, 
      'Content-Type': 'application/json' 
    },
  });
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  return res.json();
};

const StatusBadge = ({ status }) => {
  const map = {
    pending: 'bg-amber-100 text-amber-700',
    open: 'bg-amber-100 text-amber-700',
    resolved: 'bg-blue-100 text-blue-700',
    rejected: 'bg-red-100 text-red-700',
    active: 'bg-emerald-100 text-emerald-700',
    on_duty: 'bg-green-100 text-green-700',
    off_duty: 'bg-gray-100 text-gray-600',
  };

  const style = map[status?.toLowerCase()] || 'bg-gray-100 text-gray-500';
  const label = status?.charAt(0).toUpperCase() + status?.slice(1) || 'Unknown';

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${style}`}>
      <span className="w-2 h-2 bg-current rounded-full" />
      {label}
    </span>
  );
};

const SeverityPill = ({ severity }) => {
  const map = {
    high: 'bg-red-100 text-red-700',
    medium: 'bg-amber-100 text-amber-700',
    low: 'bg-green-100 text-green-700',
  };
  const color = map[severity?.toLowerCase()] || 'bg-gray-100 text-gray-500';
  return (
    <span className={`px-3 py-1 text-xs font-medium rounded-full ${color}`}>
      {severity?.charAt(0).toUpperCase() + severity?.slice(1) || 'Low'}
    </span>
  );
};

const StatCard = ({ label, value, color = 'bg-white' }) => (
  <div className={`${color} p-6 rounded-2xl border border-gray-100 shadow-sm`}>
    <p className="text-4xl font-bold text-gray-900">{value}</p>
    <p className="mt-1 text-sm font-medium tracking-wider text-gray-500 uppercase">{label}</p>
  </div>
);

const Section = ({ title, icon: Icon, children, badge }) => (
  <div className="overflow-hidden bg-white border border-gray-100 rounded-2xl">
    <div className="flex items-center justify-between px-6 py-4 border-b">
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5 text-green-600" />
        <h3 className="font-semibold text-gray-900">{title}</h3>
        {badge !== undefined && (
          <span className="px-3 py-1 text-xs font-bold text-green-700 bg-green-100 rounded-full">
            {badge}
          </span>
        )}
      </div>
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const ClientDashboard = () => {
  const [activeTab, setActiveTab] = useState('incidents'); // Default to Incidents as per your image
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState({});
  const [data, setData] = useState({
    contracts: [], guards: [], incidents: [], shifts: [], visitors: [], applications: []
  });

  const siteId = localStorage.getItem('siteId');
  const clientId = localStorage.getItem('clientId'); // ← Add this during login if needed

  // Fetch data filtered by site_id (and client_id if applicable)
  const fetchData = useCallback(async (key, baseUrl) => {
    if (!siteId && ['guards', 'incidents', 'shifts', 'visitors'].includes(key)) {
      console.warn(`Missing siteId for ${key}`);
      return;
    }

    setLoading(prev => ({ ...prev, [key]: true }));

    try {
      let url = baseUrl;
      const params = new URLSearchParams();

      if (siteId) params.append('site_id', siteId);
      if (clientId) params.append('client_id', clientId);

      if (params.toString()) url += `?${params.toString()}`;

      const res = await apiFetch(url);
      const result = Array.isArray(res) ? res : res.data || res.results || [];

      setData(prev => ({ ...prev, [key]: result }));
    } catch (err) {
      console.error(`Error fetching ${key}:`, err);
      setData(prev => ({ ...prev, [key]: [] }));
    } finally {
      setLoading(prev => ({ ...prev, [key]: false }));
    }
  }, [siteId, clientId]);

  useEffect(() => {
    Object.entries(API_BASE).forEach(([key, url]) => fetchData(key, url));
  }, [fetchData]);

  // Derived Data
  const today = new Date().toDateString();
  const openIncidents = data.incidents.filter(i => ['open'].includes(i.status?.toLowerCase()));
  const pendingIncidents = data.incidents.filter(i => ['pending'].includes(i.status?.toLowerCase()));
  const resolvedIncidents = data.incidents.filter(i => ['resolved'].includes(i.status?.toLowerCase()));

  const filteredIncidents = data.incidents.filter(item =>
    item.title?.toLowerCase().includes(search.toLowerCase()) ||
    item.incident_type?.toLowerCase().includes(search.toLowerCase()) ||
    item.location?.toLowerCase().includes(search.toLowerCase())
  );

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'guards', label: 'Guards', count: data.guards.length },
    { id: 'incidents', label: 'Incidents', count: data.incidents.length },
    { id: 'contracts', label: 'Contracts', count: data.contracts.length },
    { id: 'shifts', label: 'Shifts' },
    { id: 'visitors', label: 'Visitors' },
    { id: 'applications', label: 'Applications' },
  ];

  return (
    <div className="min-h-screen p-6 bg-gray-50">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Client Portal</h1>
          <p className="text-gray-500">Manson Security Management</p>
          {siteId && <p className="mt-1 text-xs text-green-600">Site ID: {siteId}</p>}
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums">
            {new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="text-sm text-gray-500">Nairobi, Kenya</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex p-1 mb-8 bg-white border border-gray-100 rounded-2xl w-fit">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setSearch(''); }}
            className={`px-6 py-3 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.id 
                ? 'bg-green-700 text-white shadow' 
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-2 bg-green-600 text-white text-xs px-2 py-0.5 rounded-full">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* INCIDENTS TAB - Matching your screenshot */}
      {activeTab === 'incidents' && (
        <>
          {/* Incident Stats */}
          <div className="grid grid-cols-2 gap-4 mb-8 md:grid-cols-4">
            <StatCard label="TOTAL" value={data.incidents.length} />
            <StatCard label="OPEN" value={openIncidents.length} color="bg-yellow-50" />
            <StatCard label="PENDING" value={pendingIncidents.length} color="bg-amber-50" />
            <StatCard label="RESOLVED" value={resolvedIncidents.length} color="bg-emerald-50" />
          </div>

          <Section title="All Incidents" icon={AlertCircle} badge={data.incidents.length}>
            <div className="relative mb-6">
              <Search className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search incidents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full py-3 pr-4 border border-gray-200 pl-11 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-200"
              />
            </div>

            {loading.incidents ? (
              <div className="py-12 text-center">Loading incidents...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs tracking-wider text-gray-500 uppercase border-b border-gray-100">
                      <th className="px-4 py-4 text-left">TITLE</th>
                      <th className="px-4 py-4 text-left">TYPE</th>
                      <th className="px-4 py-4 text-left">LOCATION</th>
                      <th className="px-4 py-4 text-left">SEVERITY</th>
                      <th className="px-4 py-4 text-left">REPORTED BY</th>
                      <th className="px-4 py-4 text-left">DATE</th>
                      <th className="px-4 py-4 text-left">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredIncidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4 font-medium">{inc.title || inc.incident_type}</td>
                        <td className="px-4 py-4 text-gray-600">{inc.incident_type || '—'}</td>
                        <td className="px-4 py-4 text-gray-600">{inc.location || '—'}</td>
                        <td className="px-4 py-4">
                          <SeverityPill severity={inc.severity} />
                        </td>
                        <td className="px-4 py-4 text-gray-600">{inc.reported_by_name || '—'}</td>
                        <td className="px-4 py-4 text-gray-500">
                          {inc.created_at ? new Date(inc.created_at).toLocaleDateString('en-KE') : '—'}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={inc.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}

      {/* You can expand other tabs similarly */}

      <div className="mt-12 text-sm text-center text-gray-400">
        © {new Date().getFullYear()} Manson Security Management System
      </div>
    </div>
  );
};

export default ClientDashboard;