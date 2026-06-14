// Visitors.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Eye, Search, X, RefreshCw, Users, MapPin, Clock,
  UserPlus, Shield, AlertCircle, LogOut
} from 'lucide-react';

const apiFetch = async (url, token, options = {}) => {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Server error' }));
    throw new Error(err.message || res.statusText);
  }
  return res.json();
};

const fmt = {
  time: d => new Date(d).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }),
  date: d => new Date(d).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
  datetime: d => `${fmt.date(d)} ${fmt.time(d)}`,
  duration: (checkIn, checkOut) => {
    const ms = new Date(checkOut || Date.now()) - new Date(checkIn);
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  },
};

const StatusPill = ({ status }) => {
  const map = {
    active:    { cls: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Inside', dot: 'bg-amber-500 animate-pulse' },
    completed: { cls: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: 'Checked Out', dot: 'bg-emerald-500' },
  };
  const s = map[(status || 'active').toLowerCase()] || map.active;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${s.cls}`}>
      <span className={`w-2 h-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

const Visitors = ({ user = {}, token }) => {
  const resolvedToken = token || localStorage.getItem('token');
  const role = user.role?.toLowerCase();
  const isGuard = role === 'guard';
  const isAdmin = ['admin', 'director'].includes(role);
  const isClient = role === 'client';

  // Client's assigned site IDs — support both array and single value
  const clientSiteIds = isClient
    ? (Array.isArray(user.site_ids) ? user.site_ids : [user.site_id]).filter(Boolean)
    : [];

  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedRow, setExpandedRow] = useState(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingOutId, setCheckingOutId] = useState(null);

  const [formData, setFormData] = useState({
    visitor_name: '', id_number: '', phone: '', host_name: '',
    host_department: '', purpose: '', vehicle_reg: '', items_brought: '',
    site_id: user.site_id || '',
  });

  const fetchVisitors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/api/visitors', resolvedToken);
      setVisitors(Array.isArray(data) ? data : data.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [resolvedToken]);

  useEffect(() => {
    fetchVisitors();
  }, [fetchVisitors]);

  // Check-in Handler
  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (!formData.visitor_name || !formData.host_name || !formData.purpose) {
      alert("Please fill required fields");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/visitors/checkin', resolvedToken, {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      setShowCheckInModal(false);
      setFormData(prev => ({ ...prev, visitor_name: '', id_number: '', phone: '', host_name: '', host_department: '', purpose: '', vehicle_reg: '', items_brought: '' }));
      fetchVisitors();
    } catch (err) {
      alert(`Check-in failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Check-out Handler
  const handleCheckOut = async (id) => {
    if (!confirm("Check out this visitor?")) return;
    
    setCheckingOutId(id);
    try {
      await apiFetch(`/api/visitors/${id}/checkout`, resolvedToken, { method: 'PUT' });
      fetchVisitors();
    } catch (err) {
      alert(`Check-out failed: ${err.message}`);
    } finally {
      setCheckingOutId(null);
    }
  };

  const filtered = visitors.filter(v => {
    // Clients only see visitors from their assigned sites
    if (isClient && !clientSiteIds.includes(String(v.site_id))) return false;
    if (statusFilter !== 'all' && v.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return [
        v.visitor_name, v.host_name, v.purpose, v.id_number,
        v.phone, v.site_name, v.site_id
      ].some(field => field?.toString().toLowerCase().includes(q));
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      <div className="space-y-6 p-6 font-sans">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-extrabold text-green-800">Visitor Records</h2>
            <p className="text-green-700 mt-1">
              {isGuard ? "Manage site check-ins"
                : isAdmin ? "All visitors across sites"
                : isClient ? `Visitors for your site${clientSiteIds.length > 1 ? 's' : ''}`
                : "Site visitor log"}
            </p>
          </div>
          <div className="flex gap-3">
            {isGuard && (
              <button
                onClick={() => setShowCheckInModal(true)}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-2xl font-semibold transition"
              >
                <UserPlus size={20} /> New Check-In
              </button>
            )}
            <button
              onClick={fetchVisitors}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-3 border border-green-200 rounded-2xl hover:bg-green-100 text-green-800 bg-white"
            >
              <RefreshCw className={loading ? "animate-spin" : ""} size={18} /> Refresh
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-green-100 rounded-3xl p-6 shadow-sm">
            <p className="text-sm text-green-700">Total Visitors</p>
            <p className="text-4xl font-bold text-green-800">{filtered.length}</p>
          </div>
          <div className="bg-white border border-amber-100 rounded-3xl p-6 shadow-sm">
            <p className="text-sm text-amber-600">Currently Inside</p>
            <p className="text-4xl font-bold text-amber-600">{filtered.filter(v => v.status === 'active').length}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-3xl p-4 flex gap-3 border border-green-100">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 text-green-500" size={18} />
            <input
              type="text"
              placeholder="Search visitor, host, purpose..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-[#f6f8f7] border border-green-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-200 text-green-800 placeholder-green-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-5 py-3 border border-green-100 rounded-2xl bg-[#f6f8f7] text-green-800"
          >
            <option value="all">All Status</option>
            <option value="active">Inside</option>
            <option value="completed">Checked Out</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-3xl overflow-hidden border border-green-100 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f6f8f7]">
                <tr>
                  <th className="text-left p-4 font-semibold text-green-800">VISITOR</th>
                  <th className="text-left p-4 font-semibold text-green-800">HOST</th>
                  <th className="text-left p-4 font-semibold text-green-800">PURPOSE</th>
                  <th className="text-left p-4 font-semibold text-green-800">SITE</th>
                  <th className="text-left p-4 font-semibold text-green-800">CHECK IN</th>
                  <th className="text-left p-4 font-semibold text-green-800">DURATION</th>
                  <th className="text-left p-4 font-semibold text-green-800">STATUS</th>
                  <th className="w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-12 text-center text-green-600">No matching visitors found</td>
                  </tr>
                ) : (
                  filtered.map(v => (
                    <React.Fragment key={v.id}>
                      <tr
                        className="hover:bg-[#f6f8f7] cursor-pointer text-green-800"
                        onClick={() => setExpandedRow(expandedRow === v.id ? null : v.id)}
                      >
                        <td className="p-4 font-medium text-green-800">{v.visitor_name}</td>
                        <td className="p-4 text-green-800">{v.host_name}</td>
                        <td className="p-4 text-green-700 max-w-xs truncate">{v.purpose}</td>
                        <td className="p-4 text-green-800">
                          <div className="flex items-center gap-1.5">
                            <MapPin size={16} className="text-green-600" />
                            {v.site_name || v.site_id}
                          </div>
                        </td>
                        <td className="p-4 text-sm whitespace-nowrap text-green-800">{fmt.datetime(v.check_in_time)}</td>
                        <td className="p-4 text-sm font-medium text-green-800">{fmt.duration(v.check_in_time, v.check_out_time)}</td>
                        <td className="p-4"><StatusPill status={v.status} /></td>
                        <td className="p-4">
                          {v.status === 'active' && (isGuard || isAdmin) && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleCheckOut(v.id); }}
                              disabled={checkingOutId === v.id}
                              className="flex items-center gap-1.5 text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
                            >
                              <LogOut size={16} />
                              {checkingOutId === v.id ? 'Checking Out...' : 'Check Out'}
                            </button>
                          )}
                        </td>
                      </tr>

                      {expandedRow === v.id && (
                        <tr className="bg-[#f6f8f7]">
                          <td colSpan="8" className="p-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-green-800">
                              <div><strong>ID Number:</strong> {v.id_number || '—'}</div>
                              <div><strong>Phone:</strong> {v.phone || '—'}</div>
                              <div><strong>Vehicle:</strong> {v.vehicle_reg || '—'}</div>
                              <div><strong>Items:</strong> {v.items_brought || '—'}</div>
                              <div><strong>Guard ID:</strong> {v.guard_id || '—'}</div>
                              <div><strong>Check Out:</strong> {v.check_out_time ? fmt.datetime(v.check_out_time) : 'Still Inside'}</div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Check-In Modal */}
        {showCheckInModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-auto">
              <div className="p-6 border-b sticky top-0 bg-white">
                <h3 className="text-2xl font-bold text-green-800">New Visitor Check-In</h3>
              </div>
              <form onSubmit={handleCheckIn} className="p-6 space-y-5">
                <input
                  type="text" required placeholder="Visitor Full Name *"
                  value={formData.visitor_name}
                  onChange={e => setFormData({...formData, visitor_name: e.target.value})}
                  className="w-full px-4 py-3 border border-green-200 rounded-2xl text-green-800 placeholder-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 bg-[#f6f8f7]"
                />
                <input
                  type="text" placeholder="ID Number"
                  value={formData.id_number}
                  onChange={e => setFormData({...formData, id_number: e.target.value})}
                  className="w-full px-4 py-3 border border-green-200 rounded-2xl text-green-800 placeholder-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 bg-[#f6f8f7]"
                />
                <input
                  type="text" required placeholder="Host Name *"
                  value={formData.host_name}
                  onChange={e => setFormData({...formData, host_name: e.target.value})}
                  className="w-full px-4 py-3 border border-green-200 rounded-2xl text-green-800 placeholder-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 bg-[#f6f8f7]"
                />
                <textarea
                  required placeholder="Purpose of Visit *"
                  value={formData.purpose}
                  onChange={e => setFormData({...formData, purpose: e.target.value})}
                  className="w-full px-4 py-3 border border-green-200 rounded-2xl h-28 text-green-800 placeholder-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 bg-[#f6f8f7]"
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="tel" placeholder="Phone"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl text-green-800 placeholder-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 bg-[#f6f8f7]"
                  />
                  <input
                    type="text" placeholder="Vehicle Reg"
                    value={formData.vehicle_reg}
                    onChange={e => setFormData({...formData, vehicle_reg: e.target.value})}
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl text-green-800 placeholder-green-500 focus:outline-none focus:ring-2 focus:ring-green-200 bg-[#f6f8f7]"
                  />
                </div>
                <button
                  type="submit" disabled={submitting}
                  className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl transition disabled:opacity-60"
                >
                  {submitting ? 'Checking In...' : 'Check In Visitor'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Visitors;