import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield, Users, Clock, AlertCircle, UserCheck, Building2,
  Calendar, Eye, ClipboardList, RefreshCw, Search, MapPin,
  Phone, Mail, ChevronRight, Activity, TrendingUp, CheckCircle2
} from 'lucide-react';

// ─── API ────────────────────────────────────────────────────────────────────

const API_BASE = {
  guards:       '/api/guards',          // users WHERE role='guard' joined assignments
  incidents:    '/api/incidents',
  shifts:       '/api/shifts',
  visitors:     '/api/visitors',        // visitor_logs
  applications: '/api/applications',    // guard_applications
  site:         '/api/site',            // single site info
};

const apiFetch = async (url) => {
  const token = localStorage.getItem('token');
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`Failed: ${url}`);
  return res.json();
};

// ─── SHARED COMPONENTS ──────────────────────────────────────────────────────

const StatusBadge = ({ status }) => {
  const map = {
    pending:     'bg-amber-50 text-amber-700 border border-amber-200',
    open:        'bg-yellow-50 text-yellow-700 border border-yellow-200',
    resolved:    'bg-blue-50 text-blue-700 border border-blue-200',
    rejected:    'bg-red-50 text-red-700 border border-red-200',
    active:      'bg-emerald-50 text-emerald-700 border border-emerald-200',
    on_duty:     'bg-green-50 text-green-700 border border-green-200',
    off_duty:    'bg-gray-50 text-gray-600 border border-gray-200',
    'checked in':  'bg-green-50 text-green-700 border border-green-200',
    'checked out': 'bg-gray-50 text-gray-500 border border-gray-200',
    completed:   'bg-blue-50 text-blue-700 border border-blue-200',
    terminated:  'bg-red-50 text-red-700 border border-red-200',
    approved:    'bg-emerald-50 text-emerald-700 border border-emerald-200',
    inactive:    'bg-gray-50 text-gray-500 border border-gray-200',
  };
  const key = status?.toLowerCase();
  const style = map[key] || 'bg-gray-50 text-gray-500 border border-gray-200';
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${style}`}>
      <span className="w-1.5 h-1.5 bg-current rounded-full opacity-80" />
      {label}
    </span>
  );
};

const SeverityPill = ({ severity }) => {
  const map = {
    high:   'bg-red-50 text-red-700 border border-red-200',
    medium: 'bg-amber-50 text-amber-700 border border-amber-200',
    low:    'bg-green-50 text-green-700 border border-green-200',
  };
  const color = map[severity?.toLowerCase()] || 'bg-gray-50 text-gray-500 border border-gray-200';
  return (
    <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${color}`}>
      {severity ? severity.charAt(0).toUpperCase() + severity.slice(1) : 'Low'}
    </span>
  );
};

const StatCard = ({ label, value, sub, color = 'bg-white', accent = 'bg-green-500' }) => (
  <div className={`${color} p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden`}>
    <div className={`absolute top-0 left-0 w-1 h-full ${accent} rounded-l-2xl`} />
    <p className="text-3xl font-bold text-gray-900 tabular-nums">{value ?? 0}</p>
    <p className="mt-1 text-xs font-semibold tracking-widest text-gray-400 uppercase">{label}</p>
    {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
  </div>
);

const Section = ({ title, icon: Icon, children, badge, action }) => (
  <div className="overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-sm">
    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
      <div className="flex items-center gap-3">
        <div className="p-1.5 bg-green-50 rounded-lg">
          <Icon className="w-4 h-4 text-green-600" />
        </div>
        <h3 className="font-semibold text-gray-800">{title}</h3>
        {badge !== undefined && (
          <span className="px-2.5 py-0.5 text-xs font-bold text-green-700 bg-green-50 border border-green-100 rounded-full">
            {badge}
          </span>
        )}
      </div>
      {action}
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const EmptyState = ({ message = 'No records found' }) => (
  <div className="py-16 text-center text-gray-400">
    <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
    <p className="text-sm">{message}</p>
  </div>
);

const LoadingRow = () => (
  <div className="py-16 text-center text-gray-400 text-sm animate-pulse">Loading…</div>
);

const SearchBar = ({ value, onChange, placeholder }) => (
  <div className="relative mb-5">
    <Search className="absolute left-4 top-3.5 w-4 h-4 text-gray-300" />
    <input
      type="text"
      placeholder={placeholder || 'Search…'}
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full py-3 pr-4 border border-gray-100 pl-11 rounded-xl bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-200"
    />
  </div>
);

const TH = ({ children }) => (
  <th className="px-4 py-3 text-left text-xs font-semibold tracking-widest text-gray-400 uppercase">{children}</th>
);
const TD = ({ children, className = '' }) => (
  <td className={`px-4 py-3.5 text-sm ${className}`}>{children}</td>
);

// ─── TAB COMPONENTS ─────────────────────────────────────────────────────────

const OverviewTab = ({ data, siteInfo }) => {
  const openInc   = data.incidents.filter(i => i.status?.toLowerCase() === 'open').length;
  const activeGuards = data.guards.filter(g => g.status?.toLowerCase() === 'active' || g.is_active === 1).length;
  const todayVisitors = data.visitors.filter(v => {
    const d = new Date(v.check_in);
    return d.toDateString() === new Date().toDateString();
  }).length;
  const pendingApps = data.applications.filter(a => a.status?.toLowerCase() === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Site Info Card */}
      {siteInfo && (
        <div className="bg-gradient-to-r from-green-700 to-green-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-green-200 text-xs font-semibold uppercase tracking-widest mb-1">Your Site</p>
              <h2 className="text-2xl font-bold">{siteInfo.site_name}</h2>
              <p className="text-green-200 mt-1 text-sm flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {siteInfo.county}{siteInfo.zone ? `, ${siteInfo.zone}` : ''}
              </p>
            </div>
            <div className="bg-white/10 p-3 rounded-xl">
              <Shield className="w-8 h-8 text-white" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 flex gap-6 text-sm">
            <div>
              <p className="text-green-200 text-xs">Site ID</p>
              <p className="font-semibold">{siteInfo.site_id}</p>
            </div>
            <div>
              <p className="text-green-200 text-xs">Region</p>
              <p className="font-semibold">{siteInfo.region || '—'}</p>
            </div>
            <div>
              <p className="text-green-200 text-xs">Status</p>
              <p className="font-semibold capitalize">{siteInfo.status}</p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Guards" value={data.guards.length} sub={`${activeGuards} active`} accent="bg-green-500" />
        <StatCard label="Open Incidents" value={openInc} color="bg-red-50" accent="bg-red-400" />
        <StatCard label="Today's Visitors" value={todayVisitors} color="bg-blue-50" accent="bg-blue-400" />
        <StatCard label="Pending Applications" value={pendingApps} color="bg-amber-50" accent="bg-amber-400" />
      </div>

      {/* Recent Incidents */}
      <Section title="Recent Incidents" icon={AlertCircle} badge={data.incidents.length}>
        {data.incidents.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-50">
              <TH>Title</TH><TH>Type</TH><TH>Severity</TH><TH>Date</TH><TH>Status</TH>
            </tr></thead>
            <tbody className="divide-y divide-gray-50">
              {data.incidents.slice(0, 5).map(inc => (
                <tr key={inc.id} className="hover:bg-gray-50/50">
                  <TD className="font-medium text-gray-800">{inc.title || inc.incident_type || '—'}</TD>
                  <TD className="text-gray-500">{inc.incident_type || '—'}</TD>
                  <TD><SeverityPill severity={inc.severity} /></TD>
                  <TD className="text-gray-400">{inc.incident_date ? new Date(inc.incident_date).toLocaleDateString('en-KE') : '—'}</TD>
                  <TD><StatusBadge status={inc.status} /></TD>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      {/* Today's Shifts */}
      <Section title="Today's Shifts" icon={Clock} badge={data.shifts.length}>
        {data.shifts.length === 0 ? <EmptyState message="No shifts scheduled today" /> : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-50">
              <TH>Shift Type</TH><TH>Start</TH><TH>End</TH><TH>Supervisor</TH><TH>Status</TH>
            </tr></thead>
            <tbody className="divide-y divide-gray-50">
              {data.shifts.slice(0, 5).map(s => (
                <tr key={s.shift_id} className="hover:bg-gray-50/50">
                  <TD className="font-medium text-gray-800 capitalize">{s.shift_type || '—'}</TD>
                  <TD className="text-gray-500">{s.start_time || '—'}</TD>
                  <TD className="text-gray-500">{s.end_time || '—'}</TD>
                  <TD className="text-gray-500">{s.supervisor_name || '—'}</TD>
                  <TD><StatusBadge status={s.status} /></TD>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  );
};

const GuardsTab = ({ guards, loading }) => {
  const [search, setSearch] = useState('');
  const filtered = guards.filter(g =>
    `${g.first_name} ${g.surname} ${g.staff_id} ${g.zone}`.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <Section title="Assigned Guards" icon={UserCheck} badge={guards.length}>
      <SearchBar value={search} onChange={setSearch} placeholder="Search by name, ID, zone…" />
      {loading ? <LoadingRow /> : filtered.length === 0 ? <EmptyState /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-50">
              <TH>Guard</TH><TH>Staff ID</TH><TH>Zone</TH><TH>Shift</TH><TH>Phone</TH><TH>Status</TH>
            </tr></thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(g => (
                <tr key={g.staff_id} className="hover:bg-gray-50/50">
                  <TD>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs">
                        {g.first_name?.[0]}{g.surname?.[0]}
                      </div>
                      <span className="font-medium text-gray-800">{g.first_name} {g.surname}</span>
                    </div>
                  </TD>
                  <TD className="text-gray-500 font-mono text-xs">{g.staff_id}</TD>
                  <TD className="text-gray-500">{g.zone || g.assignment_zone || '—'}</TD>
                  <TD className="text-gray-500 capitalize">{g.shift_type || g.assignment_shift || '—'}</TD>
                  <TD className="text-gray-500">{g.phone || '—'}</TD>
                  <TD><StatusBadge status={g.is_active ? 'active' : (g.status || 'inactive')} /></TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
};

const IncidentsTab = ({ incidents, loading }) => {
  const [search, setSearch] = useState('');
  const open     = incidents.filter(i => i.status?.toLowerCase() === 'open').length;
  const pending  = incidents.filter(i => i.status?.toLowerCase() === 'pending').length;
  const resolved = incidents.filter(i => i.status?.toLowerCase() === 'resolved').length;

  const filtered = incidents.filter(i =>
    `${i.title} ${i.incident_type} ${i.location}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Total" value={incidents.length} />
        <StatCard label="Open" value={open} color="bg-yellow-50" accent="bg-yellow-400" />
        <StatCard label="Pending" value={pending} color="bg-amber-50" accent="bg-amber-400" />
        <StatCard label="Resolved" value={resolved} color="bg-emerald-50" accent="bg-emerald-500" />
      </div>
      <Section title="All Incidents" icon={AlertCircle} badge={incidents.length}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by title, type, location…" />
        {loading ? <LoadingRow /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-50">
                <TH>Title</TH><TH>Type</TH><TH>Location</TH><TH>Severity</TH>
                <TH>Reported By</TH><TH>Date</TH><TH>Status</TH>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0
                  ? <tr><td colSpan={7}><EmptyState /></td></tr>
                  : filtered.map(inc => (
                    <tr key={inc.id} className="hover:bg-gray-50/50">
                      <TD className="font-medium text-gray-800">{inc.title || inc.incident_type || '—'}</TD>
                      <TD className="text-gray-500">{inc.incident_type || '—'}</TD>
                      <TD className="text-gray-500">{inc.location || '—'}</TD>
                      <TD><SeverityPill severity={inc.severity} /></TD>
                      <TD className="text-gray-500 font-mono text-xs">{inc.reported_by || '—'}</TD>
                      <TD className="text-gray-400">
                        {inc.incident_date ? new Date(inc.incident_date).toLocaleDateString('en-KE') : '—'}
                      </TD>
                      <TD><StatusBadge status={inc.status} /></TD>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
};

const ShiftsTab = ({ shifts, loading }) => {
  const [search, setSearch] = useState('');
  const filtered = shifts.filter(s =>
    `${s.shift_type} ${s.supervisor_name} ${s.status}`.toLowerCase().includes(search.toLowerCase())
  );
  const today = new Date().toISOString().split('T')[0];
  const todayShifts = shifts.filter(s => s.shift_date === today).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Total Shifts" value={shifts.length} />
        <StatCard label="Today" value={todayShifts} color="bg-blue-50" accent="bg-blue-400" />
        <StatCard label="Pending"
          value={shifts.filter(s => s.status?.toLowerCase() === 'pending').length}
          color="bg-amber-50" accent="bg-amber-400" />
      </div>
      <Section title="Shift Schedule" icon={Clock} badge={shifts.length}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by type, supervisor, status…" />
        {loading ? <LoadingRow /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-50">
                <TH>Date</TH><TH>Shift Type</TH><TH>Start</TH><TH>End</TH>
                <TH>Supervisor</TH><TH>Status</TH>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0
                  ? <tr><td colSpan={6}><EmptyState /></td></tr>
                  : filtered.map(s => (
                    <tr key={s.shift_id} className="hover:bg-gray-50/50">
                      <TD className="text-gray-500">{s.shift_date || '—'}</TD>
                      <TD className="font-medium text-gray-800 capitalize">{s.shift_type || '—'}</TD>
                      <TD className="text-gray-500">{s.start_time || '—'}</TD>
                      <TD className="text-gray-500">{s.end_time || '—'}</TD>
                      <TD className="text-gray-500">{s.supervisor_name || '—'}</TD>
                      <TD><StatusBadge status={s.status} /></TD>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
};

const VisitorsTab = ({ visitors, loading }) => {
  const [search, setSearch] = useState('');
  const checkedIn  = visitors.filter(v => v.status?.toLowerCase() === 'checked in').length;
  const checkedOut = visitors.filter(v => v.status?.toLowerCase() === 'checked out').length;

  const filtered = visitors.filter(v =>
    `${v.visitor_name} ${v.phone_number} ${v.host_office} ${v.purpose}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Total Visitors" value={visitors.length} />
        <StatCard label="Checked In" value={checkedIn} color="bg-green-50" accent="bg-green-500" />
        <StatCard label="Checked Out" value={checkedOut} color="bg-gray-50" accent="bg-gray-400" />
      </div>
      <Section title="Visitor Log" icon={Eye} badge={visitors.length}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name, host, purpose…" />
        {loading ? <LoadingRow /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-50">
                <TH>Visitor</TH><TH>Phone</TH><TH>Host Office</TH><TH>Purpose</TH>
                <TH>Check In</TH><TH>Check Out</TH><TH>Status</TH>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0
                  ? <tr><td colSpan={7}><EmptyState /></td></tr>
                  : filtered.map(v => (
                    <tr key={v.id} className="hover:bg-gray-50/50">
                      <TD className="font-medium text-gray-800">{v.visitor_name}</TD>
                      <TD className="text-gray-500">{v.phone_number || '—'}</TD>
                      <TD className="text-gray-500">{v.host_office || '—'}</TD>
                      <TD className="text-gray-500">{v.purpose || '—'}</TD>
                      <TD className="text-gray-400 text-xs">
                        {v.check_in ? new Date(v.check_in).toLocaleString('en-KE') : '—'}
                      </TD>
                      <TD className="text-gray-400 text-xs">
                        {v.check_out ? new Date(v.check_out).toLocaleString('en-KE') : '—'}
                      </TD>
                      <TD><StatusBadge status={v.status} /></TD>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
};

const ApplicationsTab = ({ applications, loading }) => {
  const [search, setSearch] = useState('');
  const pending  = applications.filter(a => a.status?.toLowerCase() === 'pending').length;
  const approved = applications.filter(a => a.status?.toLowerCase() === 'approved').length;
  const rejected = applications.filter(a => a.status?.toLowerCase() === 'rejected').length;

  const filtered = applications.filter(a =>
    `${a.first_name} ${a.last_name} ${a.location_area} ${a.location_type}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Total" value={applications.length} />
        <StatCard label="Pending" value={pending} color="bg-amber-50" accent="bg-amber-400" />
        <StatCard label="Approved" value={approved} color="bg-emerald-50" accent="bg-emerald-500" />
      </div>
      <Section title="Guard Applications" icon={ClipboardList} badge={applications.length}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name, location…" />
        {loading ? <LoadingRow /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-50">
                <TH>Applicant</TH><TH>Contact</TH><TH>Location</TH><TH>Shift</TH>
                <TH>Guards Req.</TH><TH>Amount (KES)</TH><TH>Date</TH><TH>Status</TH>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0
                  ? <tr><td colSpan={8}><EmptyState /></td></tr>
                  : filtered.map(a => (
                    <tr key={a.id} className="hover:bg-gray-50/50">
                      <TD>
                        <div>
                          <p className="font-medium text-gray-800">{a.first_name} {a.last_name}</p>
                          <p className="text-xs text-gray-400">{a.email || '—'}</p>
                        </div>
                      </TD>
                      <TD className="text-gray-500">{a.phone_number || '—'}</TD>
                      <TD className="text-gray-500">{a.location_area || '—'}</TD>
                      <TD className="text-gray-500 capitalize">{a.assigned_shift || '—'}</TD>
                      <TD className="text-gray-500 text-center">{a.guard_quantity || '—'}</TD>
                      <TD className="text-gray-500">
                        {a.total_amount ? Number(a.total_amount).toLocaleString('en-KE') : '—'}
                      </TD>
                      <TD className="text-gray-400 text-xs">
                        {a.created_at ? new Date(a.created_at).toLocaleDateString('en-KE') : '—'}
                      </TD>
                      <TD><StatusBadge status={a.status} /></TD>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
};

// ─── MAIN DASHBOARD ─────────────────────────────────────────────────────────

const ClientDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading]     = useState({});
  const [data, setData]           = useState({
    guards: [], incidents: [], shifts: [], visitors: [], applications: []
  });
  const [siteInfo, setSiteInfo] = useState(null);
  const [time, setTime] = useState(new Date());

  const siteId   = localStorage.getItem('siteId');
  const clientId = localStorage.getItem('clientId');

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const fetchOne = useCallback(async (key, baseUrl) => {
    setLoading(prev => ({ ...prev, [key]: true }));
    try {
      const params = new URLSearchParams();
      if (siteId)   params.append('site_id', siteId);
      if (clientId) params.append('client_id', clientId);
      const url = params.toString() ? `${baseUrl}?${params}` : baseUrl;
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

  const fetchSite = useCallback(async () => {
    if (!siteId) return;
    try {
      const res = await apiFetch(`/api/site/${siteId}`);
      setSiteInfo(res.data || res);
    } catch {}
  }, [siteId]);

  const refreshAll = useCallback(() => {
    Object.entries(API_BASE).forEach(([key, url]) => {
      if (key !== 'site') fetchOne(key, url);
    });
    fetchSite();
  }, [fetchOne, fetchSite]);

  useEffect(() => { refreshAll(); }, [refreshAll]);

  const tabs = [
    { id: 'overview',      label: 'Overview',      icon: Activity },
    { id: 'guards',        label: 'Guards',         icon: UserCheck,    count: data.guards.length },
    { id: 'incidents',     label: 'Incidents',      icon: AlertCircle,  count: data.incidents.length },
    { id: 'shifts',        label: 'Shifts',         icon: Clock,        count: data.shifts.length },
    { id: 'visitors',      label: 'Visitors',       icon: Eye,          count: data.visitors.length },
    { id: 'applications',  label: 'Applications',   icon: ClipboardList, count: data.applications.length },
  ];

  const anyLoading = Object.values(loading).some(Boolean);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-700 rounded-xl">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 leading-none">Client Portal</h1>
              <p className="text-xs text-gray-400 mt-0.5">Manson Security Management</p>
            </div>
            {siteId && (
              <span className="ml-2 px-2.5 py-1 bg-green-50 text-green-700 text-xs font-mono rounded-lg border border-green-100">
                {siteId}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={refreshAll}
              className={`p-2 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-all ${anyLoading ? 'animate-spin text-green-500' : ''}`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <div className="text-right">
              <p className="text-base font-semibold tabular-nums text-gray-800">
                {time.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
              <p className="text-xs text-gray-400">
                {time.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-white border-b border-gray-100 px-6">
        <div className="max-w-7xl mx-auto flex gap-1 overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                  active
                    ? 'border-green-600 text-green-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                    active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {activeTab === 'overview'     && <OverviewTab     data={data} siteInfo={siteInfo} />}
        {activeTab === 'guards'       && <GuardsTab       guards={data.guards}           loading={loading.guards} />}
        {activeTab === 'incidents'    && <IncidentsTab    incidents={data.incidents}     loading={loading.incidents} />}
        {activeTab === 'shifts'       && <ShiftsTab       shifts={data.shifts}           loading={loading.shifts} />}
        {activeTab === 'visitors'     && <VisitorsTab     visitors={data.visitors}       loading={loading.visitors} />}
        {activeTab === 'applications' && <ApplicationsTab applications={data.applications} loading={loading.applications} />}
      </div>

      <div className="pb-8 text-xs text-center text-gray-300">
        © {new Date().getFullYear()} Manson Security Management System
      </div>
    </div>
  );
};

export default ClientDashboard;