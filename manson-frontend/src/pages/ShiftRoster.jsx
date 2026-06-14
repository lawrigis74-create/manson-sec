// ShiftRoster.jsx
import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:5001/api';

// Shared channel — MyShift listens on the same name
const CHANNEL_NAME = 'shift_roster_updates';
const broadcast = (type, payload = {}) => {
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ type, ...payload });
    ch.close();
  } catch { /* not supported — graceful fallback */ }
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

const getShiftTimes = (type) =>
  type === 'dayshift'
    ? { startTime: '06:30', endTime: '18:30' }
    : { startTime: '18:30', endTime: '06:30' };

// Format ISO or YYYY-MM-DD strings without timezone shift
const fmtDate = (raw) => {
  if (!raw) return '—';
  const clean = raw.includes('T') ? raw.split('T')[0] : raw;
  const [y, m, d] = clean.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d} ${months[parseInt(m, 10) - 1]} ${y}`;
};

// Resolve site name from shift object; fallback to sites array lookup
const resolveSiteName = (shift, sites) => {
  if (shift.site_name && shift.site_name !== 'Unknown Site') return shift.site_name;
  if (shift.is_all_sites) return '🌐 ALL SITES';
  if (shift.site_id) {
    const found = sites.find(s =>
      String(s.site_id) === String(shift.site_id) || String(s.id) === String(shift.site_id)
    );
    if (found) return `${found.site_name}${found.site_code ? ' (' + found.site_code + ')' : ''}`;
  }
  return '🌐 ALL SITES';
};

const INITIAL_FORM = {
  siteId: '',
  shiftType: 'dayshift',
  date: '',
  supervisorStaffId: '',
  supervisorName: '',
  status: 'Scheduled'
};

// ─── Small reusable badge ────────────────────────────────────────────────────
const Badge = ({ children, color = 'green' }) => {
  const palettes = {
    green:  'bg-green-100 text-green-700',
    blue:   'bg-blue-100 text-blue-700',
    purple: 'bg-purple-100 text-purple-700',
    red:    'bg-red-100 text-red-700',
    orange: 'bg-orange-100 text-orange-700',
  };
  return (
    <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-semibold ${palettes[color]}`}>
      {children}
    </span>
  );
};

// ─── Guard card shown inside the View Guards modal ───────────────────────────
const GuardCard = ({ guard, onDrop }) => (
  <div className="flex items-center justify-between p-4 border border-green-100 bg-gray-50 rounded-xl">
    <div className="flex items-center gap-3">
      <div className="flex items-center justify-center w-10 h-10 text-lg font-bold text-white bg-green-600 rounded-full">
        {(guard.full_name || '?')[0].toUpperCase()}
      </div>
      <div>
        <p className="font-semibold text-gray-800">{guard.full_name}</p>
        <p className="text-xs text-gray-400">{guard.staff_id}</p>
        {guard.registered_at && (
          <p className="text-xs text-gray-400">
            Joined: {new Date(guard.registered_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>
    </div>
    <div className="flex items-center gap-3">
      <Badge color="green">Registered</Badge>
      <button
        onClick={() => onDrop(guard)}
        className="px-3 py-1 text-sm font-medium text-red-600 transition-colors border border-red-200 rounded-lg hover:bg-red-50"
      >
        Drop
      </button>
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════════
export default function ShiftRoster() {
  const [sites, setSites]   = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  // Filters
  const [searchTerm, setSearchTerm]         = useState('');
  const [filterShiftType, setFilterShiftType] = useState('all');

  // View guards modal
  const [selectedShiftForView, setSelectedShiftForView] = useState(null);
  const [shiftGuards, setShiftGuards]   = useState([]);
  const [loadingGuards, setLoadingGuards] = useState(false);
  const [guardsError, setGuardsError]     = useState(null);

  // Drop flow
  const [selectedShiftForDrop, setSelectedShiftForDrop] = useState(null);
  const [selectedGuardToDrop, setSelectedGuardToDrop]   = useState(null);
  const [dropReason, setDropReason]       = useState('');
  const [dropDescription, setDropDescription] = useState('');
  const [dropping, setDropping]           = useState(false);

  // Join modal
  const [showJoinModal, setShowJoinModal]   = useState(false);
  const [availableShifts, setAvailableShifts] = useState([]);
  const [guardInfo, setGuardInfo]           = useState(null);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [joining, setJoining]               = useState(null); // shift_id being joined

  // ── Leave Shift modal ──────────────────────────────────────────────────────
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [myShifts, setMyShifts]             = useState([]); // shifts guard is enrolled in
  const [loadingMyShifts, setLoadingMyShifts] = useState(false);
  const [leaveReason, setLeaveReason]       = useState('');
  const [leaveDescription, setLeaveDescription] = useState('');
  const [selectedShiftToLeave, setSelectedShiftToLeave] = useState(null);
  const [leaving, setLeaving]               = useState(false);

  // ── End Shift modal ────────────────────────────────────────────────────────
  const [showEndShiftModal, setShowEndShiftModal] = useState(false);
  const [shiftsToEnd, setShiftsToEnd]       = useState([]); // active/scheduled shifts
  const [loadingShiftsToEnd, setLoadingShiftsToEnd] = useState(false);
  const [selectedShiftToEnd, setSelectedShiftToEnd] = useState(null);
  const [endNotes, setEndNotes]             = useState('');
  const [ending, setEnding]                 = useState(false);

  // Create form
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  // ── Fetch all shifts + sites ───────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      if (!token) { setError('No authentication token. Please login again.'); return; }

      const headers = getAuthHeaders();
      const [sitesRes, shiftsRes] = await Promise.all([
        fetch(`${API_BASE}/sites`, { headers }),
        fetch(`${API_BASE}/shifts`, { headers })
      ]);

      if (sitesRes.ok)  setSites(await sitesRes.json());
      if (shiftsRes.ok) setShifts(await shiftsRes.json());
      else setError('Failed to load shifts.');
    } catch {
      setError('Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Fetch guards for a specific shift ─────────────────────────────────────
  const fetchShiftGuards = useCallback(async (shiftId) => {
    setLoadingGuards(true);
    setGuardsError(null);
    setShiftGuards([]);
    try {
      let guards = [];

      const res = await fetch(`${API_BASE}/shifts/${shiftId}`, {
        headers: getAuthHeaders()
      });

      if (res.ok) {
        const data = await res.json();
        guards = Array.isArray(data)
          ? data
          : data.assigned_guards ?? data.guards ?? [];
      } else {
        const listRes = await fetch(`${API_BASE}/shifts`, {
          headers: getAuthHeaders()
        });
        if (!listRes.ok) throw new Error('Failed to load guards');
        const allShifts = await listRes.json();
        const match = allShifts.find(s => String(s.shift_id) === String(shiftId));
        guards = match?.assigned_guards ?? match?.guards ?? [];
        setShifts(allShifts);
      }

      setShiftGuards(guards);
    } catch (err) {
      setGuardsError(err.message || 'Could not load guards');
    } finally {
      setLoadingGuards(false);
    }
  }, []);

  // Re-fetch guards whenever the viewed shift changes
  useEffect(() => {
    if (selectedShiftForView) {
      fetchShiftGuards(selectedShiftForView.shift_id);
    } else {
      setShiftGuards([]);
      setGuardsError(null);
    }
  }, [selectedShiftForView, fetchShiftGuards]);

  // ── Registration window helper ─────────────────────────────────────────────
  const isRegistrationOpen = (shift) => {
    const now = new Date();
    const shiftDate = new Date(shift.shift_date);
    const [startHour, startMin] = (shift.start_time || '06:30').split(':').map(Number);
    const regStart = new Date(shiftDate);
    regStart.setHours(startHour - 2, startMin, 0);
    const regEnd = new Date(shiftDate);
    regEnd.setHours(startHour, startMin + 30, 0);
    return now >= regStart && now <= regEnd;
  };

  // ── Join modal data ────────────────────────────────────────────────────────
  const fetchJoinData = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      const [profileRes, shiftsRes] = await Promise.all([
        fetch(`${API_BASE}/profile`, { headers }),
        fetch(`${API_BASE}/shifts`, { headers })
      ]);
      if (profileRes.ok) setGuardInfo(await profileRes.json());
      if (shiftsRes.ok) {
        const all = await shiftsRes.json();
        const now = new Date();
        let upcoming = all.filter(s => new Date(s.shift_date) >= new Date(now.toDateString()));
        if (!showAllUpcoming) {
          upcoming = upcoming.filter(s => isRegistrationOpen(s));
        }
        setAvailableShifts(upcoming);
      }
    } catch { /* silent */ }
  }, [showAllUpcoming]);

  const openJoinModal = () => {
    setShowAllUpcoming(false);
    setShowJoinModal(true);
  };

  useEffect(() => {
    if (showJoinModal) fetchJoinData();
  }, [showJoinModal, showAllUpcoming, fetchJoinData]);

  // ── Join a shift ───────────────────────────────────────────────────────────
  const handleJoinShift = async (shift) => {
    if (!guardInfo) return;
    setJoining(shift.shift_id);
    try {
      const res = await fetch(`${API_BASE}/shifts/${shift.shift_id}/register`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ staff_id: guardInfo.staff_id, full_name: guardInfo.full_name })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert('✅ Successfully joined the shift!');
        setShowJoinModal(false);
        fetchData();
      } else {
        alert(`❌ ${data.message || data.error || 'Failed to join shift'}`);
      }
    } catch {
      alert('Connection error. Is the backend running?');
    } finally {
      setJoining(null);
    }
  };

  // ── Leave Shift ────────────────────────────────────────────────────────────
  const fetchMyShifts = useCallback(async () => {
    setLoadingMyShifts(true);
    try {
      const headers = getAuthHeaders();
      const [profileRes, shiftsRes] = await Promise.all([
        fetch(`${API_BASE}/profile`, { headers }),
        fetch(`${API_BASE}/shifts`, { headers })
      ]);
      const profile = profileRes.ok ? await profileRes.json() : null;
      if (profile) setGuardInfo(profile);

      if (shiftsRes.ok && profile) {
        const all = await shiftsRes.json();
        // Filter shifts where the current guard is registered
        const mine = all.filter(s => {
          const guards = s.assigned_guards ?? s.guards ?? [];
          return guards.some(g => String(g.staff_id) === String(profile.staff_id));
        });
        setMyShifts(mine);
      }
    } catch { /* silent */ }
    finally { setLoadingMyShifts(false); }
  }, []);

  const openLeaveModal = () => {
    setLeaveReason('');
    setLeaveDescription('');
    setSelectedShiftToLeave(null);
    setShowLeaveModal(true);
  };

  useEffect(() => {
    if (showLeaveModal) fetchMyShifts();
  }, [showLeaveModal, fetchMyShifts]);

  const handleLeaveShift = async () => {
    if (!selectedShiftToLeave || !leaveReason) {
      alert('Please select a shift and a reason.');
      return;
    }
    if (!guardInfo) return;
    setLeaving(true);
    try {
      const res = await fetch(`${API_BASE}/shifts/${selectedShiftToLeave.shift_id}/drop`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          staff_id: guardInfo.staff_id,
          reason: leaveReason,
          description: leaveDescription || null
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert('✅ You have successfully left the shift.');
        setShowLeaveModal(false);
        broadcast('shift_left', { shift_id: selectedShiftToLeave.shift_id });
        fetchData();
      } else {
        alert(`❌ ${data.message || 'Failed to leave shift'}`);
      }
    } catch {
      alert('Connection error. Is the backend running?');
    } finally {
      setLeaving(false);
    }
  };

  // ── End Shift ──────────────────────────────────────────────────────────────
  const fetchShiftsToEnd = useCallback(async () => {
    setLoadingShiftsToEnd(true);
    try {
      const res = await fetch(`${API_BASE}/shifts`, { headers: getAuthHeaders() });
      if (res.ok) {
        const all = await res.json();
        // Shifts that are active/scheduled and not already completed
        const active = all.filter(s =>
          s.status && !['Completed', 'completed', 'Ended', 'ended'].includes(s.status)
        );
        setShiftsToEnd(active);
      }
    } catch { /* silent */ }
    finally { setLoadingShiftsToEnd(false); }
  }, []);

  const openEndShiftModal = () => {
    setSelectedShiftToEnd(null);
    setEndNotes('');
    setShowEndShiftModal(true);
  };

  useEffect(() => {
    if (showEndShiftModal) fetchShiftsToEnd();
  }, [showEndShiftModal, fetchShiftsToEnd]);

  const handleEndShift = async () => {
    if (!selectedShiftToEnd) {
      alert('Please select a shift to end.');
      return;
    }
    if (!window.confirm(`Are you sure you want to mark this shift as Completed?\n\n${fmtDate(selectedShiftToEnd.shift_date)} · ${selectedShiftToEnd.shift_type?.toUpperCase()} · ${resolveSiteName(selectedShiftToEnd, sites)}`)) return;

    setEnding(true);
    try {
      const res = await fetch(`${API_BASE}/shifts/${selectedShiftToEnd.shift_id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: 'Completed', end_notes: endNotes || null })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert('✅ Shift marked as Completed successfully!');
        setShowEndShiftModal(false);
        broadcast('shift_ended', { shift_id: selectedShiftToEnd.shift_id });
        fetchData();
      } else {
        alert(`❌ ${data.message || 'Failed to end shift'}`);
      }
    } catch {
      alert('Connection error. Is the backend running?');
    } finally {
      setEnding(false);
    }
  };

  // ── Drop a guard ───────────────────────────────────────────────────────────
  const openDropModal = (shift, guard = null) => {
    setSelectedShiftForDrop(shift);
    setSelectedGuardToDrop(guard);
    setDropReason('');
    setDropDescription('');
  };

  const handleDropGuard = async () => {
    if (!selectedShiftForDrop || !selectedGuardToDrop || !dropReason) {
      alert('Please select a guard and a reason.');
      return;
    }
    setDropping(true);
    try {
      const res = await fetch(`${API_BASE}/shifts/${selectedShiftForDrop.shift_id}/drop`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          staff_id: selectedGuardToDrop.staff_id,
          reason: dropReason,
          description: dropDescription || null
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert('✅ Staff dropped successfully');
        setSelectedShiftForDrop(null);
        setSelectedGuardToDrop(null);
        setDropReason('');
        setDropDescription('');
        fetchData();
        if (selectedShiftForView?.shift_id === selectedShiftForDrop.shift_id) {
          fetchShiftGuards(selectedShiftForDrop.shift_id);
        }
      } else {
        alert(`❌ ${data.message || 'Failed to drop staff'}`);
      }
    } catch {
      alert('Connection error. Is the backend running?');
    } finally {
      setDropping(false);
    }
  };

  // ── Create shift ───────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.siteId || !formData.date || !formData.supervisorStaffId || !formData.supervisorName) {
      alert('Please fill all required fields.');
      return;
    }
    const token = localStorage.getItem('token');
    if (!token) return alert('Please login again.');
    setSubmitting(true);
    const { startTime, endTime } = getShiftTimes(formData.shiftType);
    const payload = {
      site_id: formData.siteId === 'all' ? null : parseInt(formData.siteId),
      is_all_sites: formData.siteId === 'all',
      shift_date: formData.date,
      start_time: startTime,
      end_time: endTime,
      shift_type: formData.shiftType,
      supervisor_staff_id: formData.supervisorStaffId,
      supervisor_name: formData.supervisorName,
      status: formData.status
    };
    try {
      const res = await fetch(`${API_BASE}/shifts`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert('Shift created successfully! ✅');
        setFormData(INITIAL_FORM);
        fetchData();
        broadcast('shift_created');
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Error: ${err.message || 'Failed to create shift'}`);
      }
    } catch {
      alert('Failed to connect to server.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Derived data ───────────────────────────────────────────────────────────
  const filteredShifts = shifts
    .filter(s => {
      const matchSearch =
        (s.site_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.shift_date || '').includes(searchTerm);
      const matchType = filterShiftType === 'all' || s.shift_type === filterShiftType;
      return matchSearch && matchType;
    })
    .sort((a, b) => new Date(b.shift_date) - new Date(a.shift_date));

  const guardCount = (shift) =>
    shift.assigned_count ?? (shift.assigned_guards?.length ?? 0);

  // ── Loading / error screens ────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
      <div className="text-center">
        <div className="mb-4 text-5xl animate-spin">⚙️</div>
        <p className="text-xl font-semibold text-green-800">Loading Shift Roster…</p>
      </div>
    </div>
  );
  if (error) return (
    <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
      <div className="p-10 text-center bg-white shadow rounded-2xl">
        <div className="mb-4 text-5xl">⚠️</div>
        <p className="mb-4 text-xl font-semibold text-red-600">{error}</p>
        <button onClick={fetchData} className="px-6 py-2 text-white bg-green-700 rounded-xl">Retry</button>
      </div>
    </div>
  );

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-900 p-6">
      <div className="mx-auto space-y-8 max-w-7xl">

        {/* ── Header ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-4xl">📅</span>
            <h1 className="text-4xl font-bold tracking-tight">Shift Roster</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Join Shift */}
            <button
              onClick={openJoinModal}
              className="flex items-center gap-2 px-6 py-3 font-semibold text-white transition-colors bg-green-700 hover:bg-green-800 rounded-xl"
            >
              👷 Join Shift
            </button>

            {/* Leave Shift */}
            <button
              onClick={openLeaveModal}
              className="flex items-center gap-2 px-6 py-3 font-semibold text-white transition-colors bg-orange-500 hover:bg-orange-600 rounded-xl"
            >
              🚪 Leave Shift
            </button>

            {/* End Shift */}
            <button
              onClick={openEndShiftModal}
              className="flex items-center gap-2 px-6 py-3 font-semibold text-white transition-colors bg-blue-700 hover:bg-blue-800 rounded-xl"
            >
              ✅ End Shift
            </button>
          </div>
        </div>

        {/* ── Create Shift Form ── */}
        <div className="p-8 bg-white border border-green-100 shadow rounded-2xl">
          <h2 className="mb-6 text-2xl font-bold">Create New Shift</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block mb-2 text-sm font-medium text-gray-600">SITE</label>
              <select name="siteId" value={formData.siteId} onChange={handleChange}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:border-green-600" required>
                <option value="">Select Site</option>
                <option value="all">🌐 ALL SITES</option>
                {sites.map(s => (
                  <option key={s.site_id} value={s.site_id}>{s.site_name} ({s.site_code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-600">SHIFT TYPE</label>
              <select name="shiftType" value={formData.shiftType} onChange={handleChange}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:border-green-600">
                <option value="dayshift">☀️ Dayshift (06:30 – 18:30)</option>
                <option value="nightshift">🌙 Nightshift (18:30 – 06:30)</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-600">DATE</label>
              <input type="date" name="date" value={formData.date} onChange={handleChange}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:border-green-600" required />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-600">SUPERVISOR STAFF ID</label>
              <input type="text" name="supervisorStaffId" value={formData.supervisorStaffId} onChange={handleChange}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:border-green-600"
                placeholder="e.g. SUP-045" required />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-600">SUPERVISOR NAME</label>
              <input type="text" name="supervisorName" value={formData.supervisorName} onChange={handleChange}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:border-green-600"
                placeholder="Full Name" required />
            </div>

            <div className="md:col-span-2">
              <button type="submit" disabled={submitting}
                className="w-full py-4 text-lg font-semibold text-white transition-colors bg-green-700 hover:bg-green-800 rounded-xl disabled:opacity-60">
                {submitting ? 'Creating…' : 'Create Shift'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Shift Roster Table ── */}
        <div className="p-8 bg-white border border-green-100 shadow rounded-2xl">
          <div className="flex flex-col justify-between gap-4 mb-6 md:flex-row md:items-center">
            <h2 className="text-2xl font-bold">Shift Roster <span className="text-green-600">({filteredShifts.length})</span></h2>
            <div className="flex w-full gap-3 md:w-auto">
              <input
                type="text"
                placeholder="Search site or date…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="flex-1 px-4 py-2.5 border border-green-200 rounded-xl focus:outline-none focus:border-green-600"
              />
              <select value={filterShiftType} onChange={e => setFilterShiftType(e.target.value)}
                className="px-4 py-2.5 border border-green-200 rounded-xl focus:outline-none focus:border-green-600">
                <option value="all">All Shifts</option>
                <option value="dayshift">Dayshift</option>
                <option value="nightshift">Nightshift</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-xs tracking-wider text-gray-500 uppercase border-b-2 border-green-100">
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Site</th>
                  <th className="px-4 py-3 text-center">Shift</th>
                  <th className="px-4 py-3 text-center">Supervisor</th>
                  <th className="px-4 py-3 text-center">Registration</th>
                  <th className="px-4 py-3 text-center">Guards</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-16 text-center text-gray-400">
                      No shifts found. Create one above.
                    </td>
                  </tr>
                ) : (
                  filteredShifts.map(shift => (
                    <tr key={shift.shift_id} className="transition-colors border-b border-green-50 hover:bg-green-50">
                      <td className="px-4 py-4 font-medium">{fmtDate(shift.shift_date)}</td>
                      <td className="px-4 py-4 text-gray-700">{resolveSiteName(shift, sites)}</td>
                      <td className="px-4 py-4 text-center">
                        <Badge color={shift.shift_type === 'dayshift' ? 'blue' : 'purple'}>
                          {shift.shift_type === 'dayshift' ? '☀️' : '🌙'} {shift.shift_type?.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-center text-gray-700">
                        {shift.supervisor_name}
                        <br />
                        <span className="text-xs text-gray-400">({shift.supervisor_staff_id})</span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        {isRegistrationOpen(shift)
                          ? <span className="font-semibold text-green-600">🟢 Open</span>
                          : <span className="font-medium text-orange-500">Closed</span>}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => setSelectedShiftForView(shift)}
                          className="font-bold text-green-700 hover:text-green-900 hover:underline"
                          title="Click to view all guards on this shift"
                        >
                          {guardCount(shift)} Guard{guardCount(shift) !== 1 ? 's' : ''}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge color={
                          ['Completed','completed','Ended','ended'].includes(shift.status)
                            ? 'blue'
                            : 'green'
                        }>
                          {['Completed','completed','Ended','ended'].includes(shift.status) ? '✅ ' : ''}{shift.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 space-x-3 text-center whitespace-nowrap">
                        <button
                          onClick={() => setSelectedShiftForView(shift)}
                          className="font-medium text-blue-600 transition-colors hover:text-blue-800"
                        >
                          View Guards
                        </button>
                        <button
                          onClick={() => openDropModal(shift)}
                          className="font-medium text-red-600 transition-colors hover:text-red-800"
                        >
                          Drop Staff
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════
          VIEW GUARDS MODAL
      ════════════════════════════════════════ */}
      {selectedShiftForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-start justify-between p-6 border-b bg-green-50 rounded-t-2xl">
              <div>
                <h3 className="text-2xl font-bold text-green-800">Guards on Shift</h3>
                <p className="mt-1 text-sm text-green-700">
                  📅 {fmtDate(selectedShiftForView.shift_date)} &nbsp;·&nbsp;
                  {selectedShiftForView.shift_type === 'dayshift' ? '☀️' : '🌙'} {selectedShiftForView.shift_type?.toUpperCase()} &nbsp;·&nbsp;
                  📍 {resolveSiteName(selectedShiftForView, sites)}
                </p>
                <p className="text-green-600 text-sm mt-0.5">
                  Supervisor: <strong>{selectedShiftForView.supervisor_name}</strong> ({selectedShiftForView.supervisor_staff_id})
                </p>
              </div>
              <button onClick={() => setSelectedShiftForView(null)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">✕</button>
            </div>

            <div className="flex items-center justify-between px-6 py-3 bg-white border-b">
              <span className="text-sm font-semibold text-gray-600">
                {loadingGuards ? 'Loading…' : `${shiftGuards.length} guard${shiftGuards.length !== 1 ? 's' : ''} on this shift`}
              </span>
              <button
                onClick={() => fetchShiftGuards(selectedShiftForView.shift_id)}
                disabled={loadingGuards}
                className="text-xs font-semibold text-green-700 hover:underline disabled:opacity-50"
              >
                🔄 Refresh
              </button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto">
              {loadingGuards ? (
                <div className="py-16 text-center text-gray-400">
                  <div className="mb-3 text-3xl animate-spin">⚙️</div>
                  <p>Fetching guards…</p>
                </div>
              ) : guardsError ? (
                <div className="py-16 text-center text-red-500">
                  <p className="mb-3">{guardsError}</p>
                  <button onClick={() => fetchShiftGuards(selectedShiftForView.shift_id)}
                    className="px-4 py-2 text-sm text-white bg-green-700 rounded-xl">
                    Retry
                  </button>
                </div>
              ) : shiftGuards.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <div className="mb-3 text-4xl">👷</div>
                  <p>No guards have joined this shift yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {shiftGuards.map((guard, idx) => (
                    <GuardCard
                      key={guard.staff_id || idx}
                      guard={guard}
                      onDrop={(g) => { openDropModal(selectedShiftForView, g); }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end p-5 border-t">
              <button onClick={() => setSelectedShiftForView(null)}
                className="px-8 py-3 font-semibold transition-colors border border-green-300 rounded-xl hover:bg-green-50">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════
          JOIN SHIFT MODAL
      ════════════════════════════════════════ */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b bg-green-50 rounded-t-2xl">
              <div>
                <h2 className="text-3xl font-bold text-green-800">Join Available Shift</h2>
                {guardInfo && (
                  <p className="mt-1 text-green-700">
                    Welcome, <strong>{guardInfo.full_name}</strong>
                    <span className="ml-2 text-xs text-gray-500">({guardInfo.staff_id})</span>
                  </p>
                )}
              </div>
              <button onClick={() => setShowJoinModal(false)} className="text-3xl text-gray-400 hover:text-gray-700">✕</button>
            </div>

            <div className="flex items-center justify-between px-6 py-3 bg-white border-b">
              <p className="text-sm text-gray-500">
                {showAllUpcoming ? 'Showing all upcoming shifts' : 'Showing shifts with open registration'}
              </p>
              <button
                onClick={() => setShowAllUpcoming(v => !v)}
                className="text-sm font-semibold text-green-700 hover:underline"
              >
                {showAllUpcoming ? '🔒 Show Only Open Now' : '📅 Show All Upcoming'}
              </button>
            </div>

            <div className="flex-1 p-6 overflow-auto">
              {availableShifts.length === 0 ? (
                <div className="py-20 text-center text-gray-400">
                  <div className="mb-4 text-4xl">🔍</div>
                  <p>No shifts available for registration right now.</p>
                  <p className="mt-2 text-sm">Try showing all upcoming shifts.</p>
                </div>
              ) : (
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-xs tracking-wider text-gray-500 uppercase border-b-2 border-green-100">
                      <th className="px-4 py-3 text-left">Date</th>
                      <th className="px-4 py-3 text-left">Site</th>
                      <th className="px-4 py-3 text-center">Shift</th>
                      <th className="px-4 py-3 text-center">Time</th>
                      <th className="px-4 py-3 text-center">Supervisor</th>
                      <th className="px-4 py-3 text-center">Guards</th>
                      <th className="px-4 py-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableShifts.map(shift => (
                      <tr key={shift.shift_id} className="transition-colors border-b border-green-50 hover:bg-green-50">
                        <td className="px-4 py-4 font-medium">{fmtDate(shift.shift_date)}</td>
                        <td className="px-4 py-4 text-gray-700">{resolveSiteName(shift, sites)}</td>
                        <td className="px-4 py-4 text-center">
                          <Badge color={shift.shift_type === 'dayshift' ? 'blue' : 'purple'}>
                            {shift.shift_type?.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-center text-gray-600">
                          {shift.start_time} – {shift.end_time}
                        </td>
                        <td className="px-4 py-4 text-center text-gray-700">{shift.supervisor_name}</td>
                        <td className="px-4 py-4 font-bold text-center text-green-700">
                          {guardCount(shift)}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <button
                            onClick={() => handleJoinShift(shift)}
                            disabled={joining === shift.shift_id}
                            className="px-6 py-2 font-semibold text-white transition-colors bg-green-700 hover:bg-green-800 rounded-xl disabled:opacity-60"
                          >
                            {joining === shift.shift_id ? 'Joining…' : 'Join'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════
          LEAVE SHIFT MODAL
      ════════════════════════════════════════ */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-lg p-8 bg-white shadow-2xl rounded-2xl">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <span className="text-4xl">🚪</span>
              <div>
                <h3 className="text-2xl font-bold text-orange-700">Leave a Shift</h3>
                {guardInfo && (
                  <p className="text-sm text-gray-500 mt-0.5">
                    {guardInfo.full_name} · {guardInfo.staff_id}
                  </p>
                )}
              </div>
            </div>

            {/* Shift picker */}
            <div className="mb-5">
              <label className="block mb-2 text-sm font-medium text-gray-600">SELECT YOUR SHIFT</label>
              {loadingMyShifts ? (
                <p className="py-3 text-sm text-gray-400">Loading your shifts…</p>
              ) : myShifts.length === 0 ? (
                <p className="py-3 text-sm text-amber-600">You are not currently registered on any shifts.</p>
              ) : (
                <select
                  value={selectedShiftToLeave?.shift_id || ''}
                  onChange={e => {
                    const s = myShifts.find(x => String(x.shift_id) === e.target.value);
                    setSelectedShiftToLeave(s || null);
                  }}
                  className="w-full px-4 py-3 border border-orange-200 rounded-xl focus:outline-none focus:border-orange-500"
                >
                  <option value="">— Choose a shift —</option>
                  {myShifts.map(s => (
                    <option key={s.shift_id} value={s.shift_id}>
                      {fmtDate(s.shift_date)} · {s.shift_type?.toUpperCase()} · {resolveSiteName(s, sites)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Reason */}
            <div className="mb-4">
              <label className="block mb-2 text-sm font-medium text-gray-600">REASON FOR LEAVING</label>
              <select
                value={leaveReason}
                onChange={e => setLeaveReason(e.target.value)}
                className="w-full px-4 py-3 border border-orange-200 rounded-xl focus:outline-none focus:border-orange-500"
              >
                <option value="">Select Reason</option>
                <option value="off">On my off day</option>
                <option value="leave">Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="emergency">Emergency</option>
                <option value="reassigned">Reassigned to another shift</option>
                <option value="other">Other</option>
              </select>
            </div>

            {leaveReason === 'other' && (
              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium text-gray-600">DESCRIPTION</label>
                <textarea
                  value={leaveDescription}
                  onChange={e => setLeaveDescription(e.target.value)}
                  className="w-full px-4 py-3 border border-orange-200 rounded-xl focus:outline-none"
                  rows="3"
                  placeholder="Please explain the reason…"
                />
              </div>
            )}

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowLeaveModal(false)}
                className="flex-1 py-4 transition-colors border border-gray-300 rounded-xl hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLeaveShift}
                disabled={!selectedShiftToLeave || !leaveReason || leaving || myShifts.length === 0}
                className="flex-1 py-4 font-semibold text-white transition-colors bg-orange-500 hover:bg-orange-600 rounded-xl disabled:opacity-50"
              >
                {leaving ? 'Leaving…' : 'Confirm Leave'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════
          END SHIFT MODAL
      ════════════════════════════════════════ */}
      {showEndShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-lg p-8 bg-white shadow-2xl rounded-2xl">
            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-4xl">✅</span>
              <div>
                <h3 className="text-2xl font-bold text-blue-800">End Shift</h3>
                <p className="text-sm text-gray-500 mt-0.5">Mark a shift as successfully completed</p>
              </div>
            </div>

            {/* Info banner */}
            <div className="flex items-start gap-3 p-4 mt-4 mb-6 text-sm text-blue-700 border border-blue-100 bg-blue-50 rounded-xl">
              <span className="text-lg mt-0.5">ℹ️</span>
              <p>Ending a shift marks it as <strong>Completed</strong> and signals that all duties were carried out successfully. This action cannot be undone.</p>
            </div>

            {/* Shift picker */}
            <div className="mb-5">
              <label className="block mb-2 text-sm font-medium text-gray-600">SELECT SHIFT TO END</label>
              {loadingShiftsToEnd ? (
                <p className="py-3 text-sm text-gray-400">Loading shifts…</p>
              ) : shiftsToEnd.length === 0 ? (
                <p className="py-3 text-sm text-gray-500">No active shifts found.</p>
              ) : (
                <select
                  value={selectedShiftToEnd?.shift_id || ''}
                  onChange={e => {
                    const s = shiftsToEnd.find(x => String(x.shift_id) === e.target.value);
                    setSelectedShiftToEnd(s || null);
                  }}
                  className="w-full px-4 py-3 border border-blue-200 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="">— Choose a shift —</option>
                  {shiftsToEnd.map(s => (
                    <option key={s.shift_id} value={s.shift_id}>
                      {fmtDate(s.shift_date)} · {s.shift_type?.toUpperCase()} · {resolveSiteName(s, sites)} · {guardCount(s)} guard{guardCount(s) !== 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Selected shift preview */}
            {selectedShiftToEnd && (
              <div className="p-4 mb-5 space-y-1 text-sm text-blue-800 border border-blue-100 bg-blue-50 rounded-xl">
                <p><strong>Date:</strong> {fmtDate(selectedShiftToEnd.shift_date)}</p>
                <p><strong>Type:</strong> {selectedShiftToEnd.shift_type === 'dayshift' ? '☀️' : '🌙'} {selectedShiftToEnd.shift_type?.toUpperCase()}</p>
                <p><strong>Site:</strong> {resolveSiteName(selectedShiftToEnd, sites)}</p>
                <p><strong>Supervisor:</strong> {selectedShiftToEnd.supervisor_name} ({selectedShiftToEnd.supervisor_staff_id})</p>
                <p><strong>Guards on duty:</strong> {guardCount(selectedShiftToEnd)}</p>
              </div>
            )}

            {/* Optional notes */}
            <div className="mb-4">
              <label className="block mb-2 text-sm font-medium text-gray-600">COMPLETION NOTES <span className="text-gray-400">(optional)</span></label>
              <textarea
                value={endNotes}
                onChange={e => setEndNotes(e.target.value)}
                className="w-full px-4 py-3 border border-blue-200 rounded-xl focus:outline-none focus:border-blue-500"
                rows="3"
                placeholder="Any remarks about how the shift went…"
              />
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowEndShiftModal(false)}
                className="flex-1 py-4 transition-colors border border-gray-300 rounded-xl hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleEndShift}
                disabled={!selectedShiftToEnd || ending || shiftsToEnd.length === 0}
                className="flex-1 py-4 font-semibold text-white transition-colors bg-blue-700 hover:bg-blue-800 rounded-xl disabled:opacity-50"
              >
                {ending ? 'Ending Shift…' : '✅ Mark as Completed'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════
          DROP STAFF MODAL
      ════════════════════════════════════════ */}
      {selectedShiftForDrop && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md p-8 bg-white shadow-2xl rounded-2xl">
            <h3 className="mb-1 text-2xl font-bold text-red-700">Drop Staff from Shift</h3>
            {selectedShiftForDrop && (
              <p className="mb-6 text-sm text-gray-500">
                {selectedShiftForDrop.shift_date} · {selectedShiftForDrop.shift_type?.toUpperCase()} · {selectedShiftForDrop.site_name || 'ALL SITES'}
              </p>
            )}

            {!selectedGuardToDrop ? (
              <div className="mb-6">
                {loadingGuards ? (
                  <p className="text-sm text-gray-400">Loading guards…</p>
                ) : shiftGuards.length === 0 ? (
                  <p className="text-sm text-amber-600">
                    No guards are on this shift yet. Open "View Guards" to load them first, or use the Drop button inside the View Guards modal.
                  </p>
                ) : (
                  <>
                    <label className="block mb-2 text-sm font-medium text-gray-600">SELECT GUARD TO DROP</label>
                    <select
                      onChange={e => {
                        const g = shiftGuards.find(g => g.staff_id === e.target.value);
                        setSelectedGuardToDrop(g || null);
                      }}
                      className="w-full px-4 py-3 border border-green-200 rounded-xl focus:outline-none focus:border-red-400"
                      defaultValue=""
                    >
                      <option value="">— Choose a guard —</option>
                      {shiftGuards.map(g => (
                        <option key={g.staff_id} value={g.staff_id}>
                          {g.full_name} ({g.staff_id})
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 mb-6 border border-red-100 bg-red-50 rounded-xl">
                <div className="flex items-center justify-center w-10 h-10 text-lg font-bold text-white bg-red-500 rounded-full">
                  {(selectedGuardToDrop.full_name || '?')[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{selectedGuardToDrop.full_name}</p>
                  <p className="text-xs text-gray-500">{selectedGuardToDrop.staff_id}</p>
                </div>
                <button
                  onClick={() => setSelectedGuardToDrop(null)}
                  className="ml-auto text-gray-400 hover:text-gray-700"
                  title="Change guard"
                >✕</button>
              </div>
            )}

            <div className="mb-4">
              <label className="block mb-2 text-sm font-medium text-gray-600">REASON</label>
              <select
                value={dropReason}
                onChange={e => setDropReason(e.target.value)}
                className="w-full px-4 py-3 border border-green-200 rounded-xl focus:outline-none focus:border-red-400"
              >
                <option value="">Select Reason</option>
                <option value="off">Guard is on his off</option>
                <option value="leave">Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="emergency">Emergency</option>
                <option value="other">Other</option>
              </select>
            </div>

            {dropReason === 'other' && (
              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium text-gray-600">DESCRIPTION</label>
                <textarea
                  value={dropDescription}
                  onChange={e => setDropDescription(e.target.value)}
                  className="w-full px-4 py-3 border border-green-200 rounded-xl focus:outline-none"
                  rows="3"
                  placeholder="Explain the reason…"
                />
              </div>
            )}

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => {
                  setSelectedShiftForDrop(null);
                  setSelectedGuardToDrop(null);
                  setDropReason('');
                  setDropDescription('');
                }}
                className="flex-1 py-4 transition-colors border border-gray-300 rounded-xl hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDropGuard}
                disabled={!selectedGuardToDrop || !dropReason || dropping}
                className="flex-1 py-4 font-semibold text-white transition-colors bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-50"
              >
                {dropping ? 'Dropping…' : 'Confirm Drop'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
