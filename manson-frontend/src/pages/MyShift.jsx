// MyShift.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';

const API_BASE = 'http://localhost:5001/api';

const fmtDate = (raw) => {
  if (!raw) return '—';
  const clean = raw.includes('T') ? raw.split('T')[0] : raw;
  const [y, m, d] = clean.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d} ${months[parseInt(m, 10) - 1]} ${y}`;
};

const resolveDisplayName = (profile) => {
  if (!profile) return '';
  const builtName = [profile.first_name, profile.surname].filter(Boolean).join(' ');
  if (builtName) return builtName;
  if (profile.full_name && !profile.full_name.startsWith('Mssl-')) return profile.full_name;
  if (profile.name && !profile.name.startsWith('Mssl-')) return profile.name;
  if (profile.username && !profile.username.startsWith('Mssl-')) return profile.username;
  return profile.staff_id || '';
};

const getAuthHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token')}`,
});

const CHANNEL_NAME = 'shift_roster_updates';

const guardMatchesProfile = (guard, profile) => {
  const profileId = profile.staff_id || profile.id || profile.user_id;
  return (
    guard.staff_id === profileId ||
    guard.user_id  === profileId ||
    guard.id       === profileId ||
    guard.staff_id === String(profile.id)
  );
};

const getShiftStatus = (shift) => {
  const now = new Date();
  const shiftDate = new Date(shift.shift_date);
  const [startH, startM] = (shift.start_time || '06:30').split(':').map(Number);
  const [endH,   endM]   = (shift.end_time   || '18:30').split(':').map(Number);
  const shiftStart = new Date(shiftDate); shiftStart.setHours(startH, startM, 0);
  const shiftEnd   = new Date(shiftDate); shiftEnd.setHours(endH, endM, 0);
  if (endH < startH) shiftEnd.setDate(shiftEnd.getDate() + 1);
  if (now < shiftStart) return { label: 'Upcoming',  color: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200', dot: '🟢' };
  if (now <= shiftEnd)  return { label: 'Ongoing',   color: 'bg-blue-100 text-blue-700 ring-1 ring-blue-200',         dot: '🔵' };
  return                       { label: 'Completed', color: 'bg-gray-100 text-gray-500 ring-1 ring-gray-200',         dot: '⚫' };
};

// ── CSV export helper ─────────────────────────────────────────────────────────
const exportToCSV = (shifts, filename = 'my-shifts.csv') => {
  const headers = ['Date', 'Site', 'Shift Type', 'Start Time', 'End Time', 'Supervisor', 'Status', 'Guards'];
  const rows = shifts.map(s => {
    const { label } = getShiftStatus(s);
    return [
      fmtDate(s.shift_date),
      s.site_name || 'ALL SITES',
      s.shift_type?.toUpperCase() || '',
      s.start_time || '',
      s.end_time || '',
      s.supervisor_name || 'Not assigned',
      label,
      s.assigned_count ?? 0,
    ];
  });
  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

// ── Small reusable components ─────────────────────────────────────────────────
const Badge = ({ children, className = '' }) => (
  <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold tracking-wide ${className}`}>
    {children}
  </span>
);

const Pill = ({ children, className = '' }) => (
  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold ${className}`}>
    {children}
  </span>
);

// ── Countdown timer component ─────────────────────────────────────────────────
const Countdown = ({ shift }) => {
  const [timeLeft, setTimeLeft] = useState('');
  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const shiftDate = new Date(shift.shift_date);
      const [h, m] = (shift.start_time || '06:30').split(':').map(Number);
      shiftDate.setHours(h, m, 0);
      const diff = shiftDate - now;
      if (diff <= 0) { setTimeLeft(''); return; }
      const hrs  = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      if (hrs > 48) { setTimeLeft(`${Math.floor(hrs / 24)}d away`); return; }
      if (hrs > 0)  { setTimeLeft(`${hrs}h ${mins}m`); return; }
      setTimeLeft(`${mins}m`);
    };
    calc();
    const id = setInterval(calc, 30000);
    return () => clearInterval(id);
  }, [shift]);

  if (!timeLeft) return null;
  return (
    <span className="ml-1.5 text-xs font-mono text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
      ⏱ {timeLeft}
    </span>
  );
};

// ── Stat Card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon, bg, border, val, sub, onClick, active }) => (
  <button
    onClick={onClick}
    className={`${bg} border-2 ${active ? border.replace('border-', 'border-') + ' ring-2 ring-offset-1' : border} rounded-2xl p-4 sm:p-5 shadow-sm flex items-center gap-3 sm:gap-4 w-full text-left transition-all hover:shadow-md hover:scale-[1.02] active:scale-[0.99] focus:outline-none`}
    style={{ WebkitTapHighlightColor: 'transparent' }}
  >
    <div className="flex-shrink-0 text-2xl sm:text-3xl">{icon}</div>
    <div className="min-w-0">
      <p className={`text-2xl sm:text-3xl font-black ${val} leading-none`}>{value}</p>
      <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wide ${sub} mt-1 truncate`}>{label}</p>
    </div>
  </button>
);

// ═══════════════════════════════════════════════════════════════════════════════
export default function MyShift() {
  const [myShifts,      setMyShifts]      = useState([]);
  const [allMyShifts,   setAllMyShifts]   = useState([]);
  const [guardInfo,     setGuardInfo]     = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [lastUpdated,   setLastUpdated]   = useState(null);

  // Active filter tab for main table: 'active' | 'completed' | 'all'
  const [tableFilter,   setTableFilter]   = useState('active');

  // Join modal
  const [showJoinModal,   setShowJoinModal]   = useState(false);
  const [availableShifts, setAvailableShifts] = useState([]);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [joining,         setJoining]         = useState(null);
  const [joinSearch,      setJoinSearch]      = useState('');

  // Drop modal
  const [selectedShiftToDrop, setSelectedShiftToDrop] = useState(null);
  const [dropReason,           setDropReason]           = useState('');
  const [dropDescription,      setDropDescription]      = useState('');
  const [dropping,             setDropping]             = useState(false);

  // Detail drawer
  const [selectedShift, setSelectedShift] = useState(null);

  // Toast
  const [toast,     setToast]   = useState(null);
  const toastTimer              = useRef(null);

  const showToast = useCallback((msg, type = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  // ── Core fetch ───────────────────────────────────────────────────────────────
  const fetchMyShifts = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) { setError('Not authenticated. Please login.'); return; }

      const headers = getAuthHeaders();
      const [profileRes, shiftsRes] = await Promise.all([
        fetch(`${API_BASE}/profile`, { headers }),
        fetch(`${API_BASE}/shifts`,  { headers }),
      ]);

      if (!profileRes.ok) { setError('Could not load your profile.'); return; }
      const rawProfile = await profileRes.json();
      const builtName  = [rawProfile.first_name, rawProfile.surname].filter(Boolean).join(' ');
      const profile    = { ...rawProfile, full_name: builtName || rawProfile.full_name || rawProfile.staff_id || '' };
      setGuardInfo(profile);

      if (!shiftsRes.ok) { setError('Could not load shifts.'); return; }
      const allShifts = await shiftsRes.json();

      // All shifts assigned to this guard (ALL statuses including completed)
      const mine = allShifts.filter(shift =>
        Array.isArray(shift.assigned_guards) &&
        shift.assigned_guards.some(g => guardMatchesProfile(g, profile))
      );

      setAllMyShifts(mine);

      // Active = Upcoming + Ongoing only (for default table view)
      const active = mine.filter(s => {
        const { label } = getShiftStatus(s);
        return label === 'Upcoming' || label === 'Ongoing';
      });

      setMyShifts(active.sort((a, b) => new Date(a.shift_date) - new Date(b.shift_date)));
      setLastUpdated(new Date());
    } catch (err) {
      console.error(err);
      setError('Failed to load shifts. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── BroadcastChannel ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetchMyShifts();
    let channel;
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (e) => {
        if (e.data?.type === 'shift_created') {
          fetchMyShifts(true);
          showToast('📅 New shift posted by supervisor!', 'success');
        }
      };
    } catch { /* graceful */ }
    return () => { channel?.close(); clearTimeout(toastTimer.current); };
  }, [fetchMyShifts, showToast]);

  // ── Available shifts ──────────────────────────────────────────────────────────
  const isRegistrationOpen = (shift) => {
    const now = new Date();
    const shiftDate = new Date(shift.shift_date);
    const [h, m] = (shift.start_time || '06:30').split(':').map(Number);
    const regStart = new Date(shiftDate); regStart.setHours(h - 2, m, 0);
    const regEnd   = new Date(shiftDate); regEnd.setHours(h, m + 30, 0);
    return now >= regStart && now <= regEnd;
  };

  const fetchAvailableShifts = useCallback(async (profile = guardInfo) => {
    if (!profile) return;
    try {
      const res = await fetch(`${API_BASE}/shifts`, { headers: getAuthHeaders() });
      if (!res.ok) return;
      const all = await res.json();
      const now = new Date();
      let filtered = all.filter(s => new Date(s.shift_date) >= new Date(now.toDateString()));
      if (!showAllUpcoming) {
        filtered = filtered.filter(s => isRegistrationOpen(s));
      }
      setAvailableShifts(filtered);
    } catch { /* silent */ }
  }, [guardInfo, showAllUpcoming]);

  const openJoinModal = useCallback(() => {
    setShowAllUpcoming(true);
    setJoinSearch('');
    setShowJoinModal(true);
  }, []);

  useEffect(() => {
    if (showJoinModal) fetchAvailableShifts();
  }, [showJoinModal, showAllUpcoming, fetchAvailableShifts]);

  // ── Join ──────────────────────────────────────────────────────────────────────
  const handleJoinShift = async (shift) => {
    if (!guardInfo) return;
    setJoining(shift.shift_id);
    try {
      const res = await fetch(`${API_BASE}/shifts/${shift.shift_id}/register`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ staff_id: guardInfo.staff_id, full_name: guardInfo.full_name }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchMyShifts(true);
        showToast('✅ Successfully joined the shift!', 'success');
      } else {
        showToast(`❌ ${data.message || data.error || 'Failed to join shift'}`, 'error');
      }
    } catch {
      showToast('Connection error. Is the backend running?', 'error');
    } finally {
      setJoining(null);
    }
  };

  // ── Drop ──────────────────────────────────────────────────────────────────────
  const handleDropShift = async () => {
    if (!selectedShiftToDrop || !dropReason) {
      showToast('Please select a reason first.', 'error');
      return;
    }
    setDropping(true);
    try {
      const res = await fetch(`${API_BASE}/shifts/${selectedShiftToDrop.shift_id}/drop`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ staff_id: guardInfo?.staff_id, reason: dropReason, description: dropDescription || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSelectedShiftToDrop(null); setDropReason(''); setDropDescription('');
        await fetchMyShifts(true);
        showToast('✅ Shift dropped successfully.', 'success');
      } else {
        showToast(`❌ ${data.message || 'Failed to drop shift'}`, 'error');
      }
    } catch {
      showToast('Error dropping shift. Try again.', 'error');
    } finally {
      setDropping(false);
    }
  };

  // ── Derived counts (all from allMyShifts for accuracy) ───────────────────────
  const totalActive = allMyShifts.filter(s => {
    const { label } = getShiftStatus(s);
    return label === 'Upcoming' || label === 'Ongoing';
  }).length;
  const upcoming  = allMyShifts.filter(s => getShiftStatus(s).label === 'Upcoming').length;
  const ongoing   = allMyShifts.filter(s => getShiftStatus(s).label === 'Ongoing').length;
  const completed = allMyShifts.filter(s => getShiftStatus(s).label === 'Completed').length;

  const displayName = resolveDisplayName(guardInfo);

  // ── Table rows based on active filter tab ────────────────────────────────────
  const tableShifts = (() => {
    if (tableFilter === 'active')    return allMyShifts.filter(s => ['Upcoming', 'Ongoing'].includes(getShiftStatus(s).label))
                                                        .sort((a, b) => new Date(a.shift_date) - new Date(b.shift_date));
    if (tableFilter === 'completed') return allMyShifts.filter(s => getShiftStatus(s).label === 'Completed')
                                                        .sort((a, b) => new Date(b.shift_date) - new Date(a.shift_date));
    return allMyShifts.slice().sort((a, b) => new Date(b.shift_date) - new Date(a.shift_date));
  })();

  const filteredAvailable = availableShifts.filter(s => {
    if (!joinSearch.trim()) return true;
    const t = joinSearch.toLowerCase();
    return (
      (s.site_name || 'ALL SITES').toLowerCase().includes(t) ||
      (s.shift_type || '').toLowerCase().includes(t) ||
      fmtDate(s.shift_date).toLowerCase().includes(t)
    );
  });

  // ── Loading ───────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="space-y-4 text-center">
        <div className="w-16 h-16 mx-auto border-4 border-green-700 rounded-full border-t-transparent animate-spin" />
        <p className="text-lg font-semibold text-green-800">Loading your shifts…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-6">
      <div className="w-full max-w-sm p-10 text-center bg-white border border-red-100 shadow-xl rounded-2xl">
        <div className="mb-4 text-5xl">⚠️</div>
        <p className="mb-6 text-lg font-semibold text-red-600">{error}</p>
        <button onClick={() => fetchMyShifts()} className="px-8 py-3 font-semibold text-white transition-colors bg-green-700 rounded-xl hover:bg-green-800">
          Retry
        </button>
      </div>
    </div>
  );

  // ── Table filter label ────────────────────────────────────────────────────────
  const tableTitle = tableFilter === 'active'
    ? 'Scheduled & Ongoing Shifts'
    : tableFilter === 'completed'
    ? 'Completed Shifts'
    : 'All My Shifts';

  // ── Main render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f0f4f1] text-green-900">

      {/* ── Top gradient banner ── */}
      <div className="px-4 py-5 shadow-lg sm:px-6 bg-gradient-to-r from-green-800 via-green-700 to-emerald-600">
        <div className="flex flex-col gap-4 mx-auto max-w-7xl sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center flex-shrink-0 w-12 h-12 text-2xl shadow-inner rounded-xl bg-white/20">
              👷
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">My Shifts</h1>
              {guardInfo && (
                <p className="text-green-200 text-sm mt-0.5">
                  {displayName && !displayName.startsWith('Mssl-') ? (
                    <>Welcome back, <strong className="text-white">{displayName}</strong>
                      <span className="ml-2 text-xs text-green-300">· {guardInfo.staff_id}</span>
                    </>
                  ) : (
                    <span className="text-green-200">{guardInfo.staff_id}</span>
                  )}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={openJoinModal}
              className="flex items-center gap-2 px-4 sm:px-5 py-2.5 bg-white text-green-800 font-bold rounded-xl hover:bg-green-50 transition-all shadow-sm text-sm"
            >
              ➕ Join New Shift
            </button>
            <button
              onClick={() => exportToCSV(allMyShifts, `shifts-${guardInfo?.staff_id || 'export'}.csv`)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/15 text-white font-semibold rounded-xl hover:bg-white/25 transition-all border border-white/20 text-sm"
              title="Download all shifts as CSV"
            >
              ⬇️ Export
            </button>
            <button
              onClick={() => fetchMyShifts()}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/15 text-white font-semibold rounded-xl hover:bg-white/25 transition-all border border-white/20 text-sm"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className={`fixed top-5 right-5 z-[200] px-5 py-4 rounded-2xl shadow-2xl font-semibold text-white text-sm max-w-xs
          ${toast.type === 'success' ? 'bg-green-600' : toast.type === 'error' ? 'bg-red-600' : 'bg-blue-600'}`}>
          {toast.msg}
        </div>
      )}

      <div className="px-4 py-6 mx-auto space-y-5 sm:px-6 max-w-7xl">

        {/* ── Stat cards — responsive 2×2 on mobile, 4×1 on desktop ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <StatCard
            label="Active Shifts"
            value={totalActive}
            icon="📋"
            bg="bg-white"
            border="border-green-200"
            val="text-green-800"
            sub="text-green-600"
            active={tableFilter === 'active'}
            onClick={() => setTableFilter('active')}
          />
          <StatCard
            label="Upcoming"
            value={upcoming}
            icon="🟢"
            bg="bg-emerald-50"
            border="border-emerald-200"
            val="text-emerald-700"
            sub="text-emerald-500"
            active={tableFilter === 'active'}
            onClick={() => setTableFilter('active')}
          />
          <StatCard
            label="Ongoing"
            value={ongoing}
            icon="🔵"
            bg="bg-blue-50"
            border="border-blue-200"
            val="text-blue-700"
            sub="text-blue-500"
            active={tableFilter === 'active'}
            onClick={() => setTableFilter('active')}
          />
          <StatCard
            label="Completed"
            value={completed}
            icon="✅"
            bg="bg-gray-50"
            border="border-gray-200"
            val="text-gray-700"
            sub="text-gray-400"
            active={tableFilter === 'completed'}
            onClick={() => setTableFilter(f => f === 'completed' ? 'active' : 'completed')}
          />
        </div>

        {/* ── Filter tab pills ── */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'active',    label: '📋 Active',    count: totalActive },
            { key: 'completed', label: '✅ Completed',  count: completed  },
            { key: 'all',       label: '🗂 All',        count: allMyShifts.length },
          ].map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTableFilter(key)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border
                ${tableFilter === key
                  ? 'bg-green-700 text-white border-green-700 shadow-sm'
                  : 'bg-white text-green-700 border-green-200 hover:bg-green-50'}`}
            >
              {label} <span className={`ml-1 ${tableFilter === key ? 'text-green-200' : 'text-gray-400'}`}>({count})</span>
            </button>
          ))}
          {/* Download current view */}
          <button
            onClick={() => exportToCSV(tableShifts, `shifts-${tableFilter}-${guardInfo?.staff_id || 'export'}.csv`)}
            className="ml-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition-all"
            title="Download current table view as CSV"
          >
            ⬇️ Download View
          </button>
        </div>

        {/* ── Main table card ── */}
        <div className="overflow-hidden bg-white border border-green-100 shadow-sm rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 border-b sm:px-6 border-green-50 bg-gradient-to-r from-green-50 to-white">
            <div>
              <h2 className="text-base font-bold text-green-900 sm:text-lg">
                {tableTitle}
                <span className="ml-2 font-semibold text-green-500">({tableShifts.length})</span>
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {tableFilter === 'completed'
                  ? 'Your past completed shifts.'
                  : tableFilter === 'all'
                  ? 'All shifts — active and completed.'
                  : 'Click a row to view details.'}
              </p>
            </div>
            {lastUpdated && (
              <span className="px-3 py-1 text-xs text-gray-400 border rounded-full bg-gray-50 whitespace-nowrap">
                ⏱ Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {tableShifts.length === 0 ? (
            <div className="py-20 text-center sm:py-24">
              <div className="mb-4 text-5xl sm:text-6xl">
                {tableFilter === 'completed' ? '🏁' : '📭'}
              </div>
              <p className="mb-2 text-lg font-semibold text-gray-500 sm:text-xl">
                {tableFilter === 'completed' ? 'No completed shifts yet' : 'No active shifts yet'}
              </p>
              <p className="max-w-xs mx-auto mb-8 text-sm text-gray-400">
                {tableFilter === 'completed'
                  ? 'Shifts you finish will appear here automatically.'
                  : 'Join a shift below or wait for your supervisor to assign you one.'}
              </p>
              {tableFilter !== 'completed' && (
                <button
                  onClick={openJoinModal}
                  className="px-8 py-3.5 bg-green-700 text-white font-bold rounded-xl hover:bg-green-800 transition-colors shadow-sm"
                >
                  Browse &amp; Join Shifts
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-xs font-bold tracking-widest text-gray-400 uppercase border-b border-green-100 bg-gray-50/70">
                    <th className="px-4 py-3 text-left sm:px-5">Date</th>
                    <th className="px-4 py-3 text-left sm:px-5">Site</th>
                    <th className="hidden px-4 py-3 text-center sm:px-5 sm:table-cell">Shift Type</th>
                    <th className="px-4 py-3 text-center sm:px-5">Time</th>
                    <th className="hidden px-4 py-3 text-center sm:px-5 md:table-cell">Supervisor</th>
                    <th className="px-4 py-3 text-center sm:px-5">Status</th>
                    <th className="hidden px-4 py-3 text-center sm:px-5 sm:table-cell">Guards</th>
                    <th className="px-4 py-3 text-center sm:px-5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tableShifts.map((shift, idx) => {
                    const { label, color, dot } = getShiftStatus(shift);
                    const isOngoing   = label === 'Ongoing';
                    const isCompleted = label === 'Completed';
                    return (
                      <tr
                        key={shift.shift_id}
                        onClick={() => setSelectedShift(shift)}
                        className={`border-b border-green-50 transition-all cursor-pointer
                          ${isOngoing   ? 'bg-blue-50/40 hover:bg-blue-50'
                          : isCompleted ? 'bg-gray-50/60 hover:bg-gray-100/80 opacity-80'
                          : 'hover:bg-green-50/60'}
                          ${idx % 2 === 0 ? '' : 'bg-gray-50/30'}`}
                      >
                        <td className="px-4 sm:px-5 py-3.5 font-semibold text-green-900 whitespace-nowrap">
                          {fmtDate(shift.shift_date)}
                          {label === 'Upcoming' && <Countdown shift={shift} />}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-gray-700 font-medium max-w-[120px] truncate">
                          {shift.site_name || (
                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              ALL SITES
                            </span>
                          )}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center hidden sm:table-cell">
                          <Badge className={shift.shift_type === 'dayshift'
                            ? 'bg-amber-100 text-amber-700 ring-1 ring-amber-200'
                            : 'bg-indigo-100 text-indigo-700 ring-1 ring-indigo-200'}>
                            {shift.shift_type === 'dayshift' ? '☀️' : '🌙'} {shift.shift_type?.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center text-gray-600 font-mono text-xs font-semibold whitespace-nowrap">
                          {shift.start_time} – {shift.end_time}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center hidden md:table-cell">
                          {shift.supervisor_name ? (
                            <div>
                              <p className="text-xs font-semibold text-green-800">{shift.supervisor_name}</p>
                              {shift.supervisor_staff_id && (
                                <p className="text-xs text-gray-400">{shift.supervisor_staff_id}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-300">Not assigned</span>
                          )}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center">
                          <Badge className={color}>{dot} {label}</Badge>
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center hidden sm:table-cell">
                          <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold
                            ${(shift.assigned_count || 0) > 0
                              ? 'bg-green-100 text-green-800 ring-1 ring-green-200'
                              : 'bg-gray-100 text-gray-400'}`}>
                            {shift.assigned_count ?? 0}
                          </span>
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center" onClick={e => e.stopPropagation()}>
                          {label === 'Upcoming' ? (
                            <button
                              onClick={() => setSelectedShiftToDrop(shift)}
                              className="px-3 sm:px-3.5 py-1.5 text-xs font-bold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                            >
                              Drop
                            </button>
                          ) : label === 'Ongoing' ? (
                            <Pill className="text-blue-700 bg-blue-100 ring-1 ring-blue-200">
                              ● In Progress
                            </Pill>
                          ) : label === 'Completed' ? (
                            <Pill className="text-gray-500 bg-gray-100 ring-1 ring-gray-200">
                              ✓ Done
                            </Pill>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          SHIFT DETAIL DRAWER
      ══════════════════════════════════════════════════════ */}
      {selectedShift && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setSelectedShift(null)}>
          <div
            className="flex flex-col w-full h-full max-w-sm overflow-y-auto bg-white shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className={`px-6 py-5 border-b
              ${getShiftStatus(selectedShift).label === 'Ongoing'
                ? 'bg-gradient-to-r from-blue-600 to-blue-500'
                : getShiftStatus(selectedShift).label === 'Completed'
                ? 'bg-gradient-to-r from-gray-600 to-gray-500'
                : 'bg-gradient-to-r from-green-700 to-emerald-600'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="mb-1 text-xs font-semibold tracking-wider uppercase text-white/70">Shift Details</p>
                  <h3 className="text-xl font-bold text-white">{fmtDate(selectedShift.shift_date)}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => exportToCSV([selectedShift], `shift-${selectedShift.shift_id}.csv`)}
                    className="flex items-center justify-center w-8 h-8 text-sm text-white transition-colors rounded-full bg-white/20 hover:bg-white/30"
                    title="Download this shift"
                  >
                    ⬇️
                  </button>
                  <button onClick={() => setSelectedShift(null)}
                    className="flex items-center justify-center w-8 h-8 text-white transition-colors rounded-full bg-white/20 hover:bg-white/30">
                    ✕
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <Badge className={getShiftStatus(selectedShift).color}>
                  {getShiftStatus(selectedShift).dot} {getShiftStatus(selectedShift).label}
                </Badge>
                <Badge className={selectedShift.shift_type === 'dayshift'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-indigo-100 text-indigo-700'}>
                  {selectedShift.shift_type === 'dayshift' ? '☀️' : '🌙'} {selectedShift.shift_type?.toUpperCase()}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Site',            value: selectedShift.site_name || 'ALL SITES' },
                  { label: 'Time',            value: `${selectedShift.start_time} – ${selectedShift.end_time}` },
                  { label: 'Supervisor',      value: selectedShift.supervisor_name || 'Not assigned' },
                  { label: 'Supervisor ID',   value: selectedShift.supervisor_staff_id || '—' },
                  { label: 'Guards Assigned', value: selectedShift.assigned_count ?? 0 },
                  { label: 'Shift ID',        value: `#${selectedShift.shift_id}` },
                ].map(({ label, value }) => (
                  <div key={label} className="p-3 border border-gray-100 bg-gray-50 rounded-xl">
                    <p className="mb-1 text-xs font-semibold tracking-wide text-gray-400 uppercase">{label}</p>
                    <p className="text-sm font-bold text-green-900">{value}</p>
                  </div>
                ))}
              </div>

              {Array.isArray(selectedShift.assigned_guards) && selectedShift.assigned_guards.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold tracking-wider text-gray-400 uppercase">Guards on This Shift</p>
                  <div className="space-y-2">
                    {selectedShift.assigned_guards.map((g, i) => (
                      <div key={i} className="flex items-center gap-3 p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl">
                        <div className="flex items-center justify-center flex-shrink-0 w-8 h-8 text-xs font-bold text-white bg-green-700 rounded-full">
                          {(g.full_name || g.staff_id || '?')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-green-900 truncate">{g.full_name || g.staff_id}</p>
                          <p className="text-xs text-gray-400">{g.staff_id}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {getShiftStatus(selectedShift).label === 'Upcoming' && (
                <button
                  onClick={() => { setSelectedShift(null); setSelectedShiftToDrop(selectedShift); }}
                  className="w-full py-3 text-sm font-bold text-red-600 transition-colors border border-red-200 bg-red-50 rounded-xl hover:bg-red-100"
                >
                  Drop This Shift
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          JOIN SHIFT MODAL
      ══════════════════════════════════════════════════════ */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl border border-green-100">
            <div className="flex items-center justify-between p-5 border-b sm:p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-t-2xl">
              <div>
                <h2 className="text-xl font-bold text-green-900 sm:text-2xl">Join a Shift</h2>
                {guardInfo && (
                  <p className="mt-0.5 text-green-700 text-sm">
                    Joining as <strong>{displayName || guardInfo.staff_id}</strong>
                    <span className="ml-2 text-xs text-gray-400">({guardInfo.staff_id})</span>
                  </p>
                )}
              </div>
              <button onClick={() => setShowJoinModal(false)}
                className="flex items-center justify-center text-lg font-bold text-gray-500 transition-colors bg-gray-100 rounded-full w-9 h-9 hover:bg-gray-200">
                ✕
              </button>
            </div>

            <div className="flex flex-col items-stretch gap-3 px-4 py-3 border-b sm:px-6 sm:flex-row sm:items-center bg-gray-50">
              <input
                type="text"
                placeholder="Search site, shift type, date…"
                value={joinSearch}
                onChange={e => setJoinSearch(e.target.value)}
                className="flex-1 px-4 py-2 text-sm bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-400"
              />
              <button
                onClick={() => setShowAllUpcoming(v => !v)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all border whitespace-nowrap
                  ${showAllUpcoming
                    ? 'bg-green-700 text-white border-green-700'
                    : 'bg-white text-green-700 border-green-300 hover:bg-green-50'}`}
              >
                {showAllUpcoming ? '📅 All Upcoming' : '🔒 Open Window Only'}
              </button>
              <span className="self-center text-xs text-gray-400 whitespace-nowrap">
                {filteredAvailable.length} shift{filteredAvailable.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex-1 overflow-auto">
              {filteredAvailable.length === 0 ? (
                <div className="py-24 text-center text-gray-400">
                  <div className="mb-4 text-5xl">🔍</div>
                  <p className="font-semibold">No shifts found</p>
                  <p className="mt-1 text-sm">Try toggling "All Upcoming" or clearing your search.</p>
                </div>
              ) : (
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="sticky top-0 text-xs font-bold tracking-widest text-gray-400 uppercase border-b border-green-100 bg-gray-50">
                      <th className="px-4 py-3 text-left sm:px-5">Date</th>
                      <th className="px-4 py-3 text-left sm:px-5">Site</th>
                      <th className="hidden px-4 py-3 text-center sm:px-5 sm:table-cell">Shift</th>
                      <th className="px-4 py-3 text-center sm:px-5">Time</th>
                      <th className="hidden px-4 py-3 text-center sm:px-5 md:table-cell">Supervisor</th>
                      <th className="hidden px-4 py-3 text-center sm:px-5 sm:table-cell">Guards</th>
                      <th className="px-4 py-3 text-center sm:px-5">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAvailable.map((shift, idx) => {
                      const alreadyJoined = allMyShifts.some(s => s.shift_id === shift.shift_id);
                      const isJoiningThis = joining === shift.shift_id;
                      return (
                        <tr
                          key={shift.shift_id}
                          className={`border-b border-green-50 transition-colors
                            ${alreadyJoined
                              ? 'bg-blue-50/60 hover:bg-blue-50'
                              : idx % 2 === 0 ? 'hover:bg-green-50/50' : 'bg-gray-50/30 hover:bg-green-50/50'}`}
                        >
                          <td className="px-4 sm:px-5 py-3.5 font-semibold text-green-900 whitespace-nowrap">
                            {fmtDate(shift.shift_date)}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-gray-700 max-w-[100px] truncate">
                            {shift.site_name || (
                              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                ALL SITES
                              </span>
                            )}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-center hidden sm:table-cell">
                            <Badge className={shift.shift_type === 'dayshift'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-indigo-100 text-indigo-700'}>
                              {shift.shift_type === 'dayshift' ? '☀️' : '🌙'} {shift.shift_type?.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-center text-gray-600 font-mono text-xs font-semibold whitespace-nowrap">
                            {shift.start_time} – {shift.end_time}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-center text-gray-700 text-xs hidden md:table-cell">
                            {shift.supervisor_name || '—'}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-center hidden sm:table-cell">
                            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold
                              ${(shift.assigned_count || 0) > 0
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-400'}`}>
                              {shift.assigned_count ?? 0}
                            </span>
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-center">
                            {alreadyJoined ? (
                              <span className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-xl ring-2 ring-blue-300 shadow-sm">
                                ✓ Joined
                              </span>
                            ) : (
                              <button
                                onClick={() => handleJoinShift(shift)}
                                disabled={isJoiningThis}
                                className={`px-4 sm:px-5 py-1.5 font-bold rounded-xl text-xs transition-all shadow-sm
                                  ${isJoiningThis
                                    ? 'bg-green-300 text-white cursor-not-allowed'
                                    : 'bg-green-700 text-white hover:bg-green-800 hover:shadow-md active:scale-95'}`}
                              >
                                {isJoiningThis ? (
                                  <span className="flex items-center gap-1.5">
                                    <span className="inline-block w-3 h-3 border-2 border-white rounded-full border-t-transparent animate-spin" />
                                    Joining…
                                  </span>
                                ) : 'Join Shift'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 px-4 py-3 text-xs text-gray-500 border-t sm:gap-6 sm:px-6 bg-gray-50 rounded-b-2xl">
              <span className="flex items-center gap-1.5">
                <span className="inline-flex items-center px-2.5 py-0.5 bg-blue-600 text-white font-bold rounded-lg text-xs">✓ Joined</span>
                Already registered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-flex items-center px-2.5 py-0.5 bg-green-700 text-white font-bold rounded-lg text-xs">Join Shift</span>
                Available to join
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          DROP SHIFT MODAL
      ══════════════════════════════════════════════════════ */}
      {selectedShiftToDrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden bg-white shadow-2xl rounded-2xl">
            <div className="px-6 py-5 bg-gradient-to-r from-red-600 to-red-500">
              <h3 className="text-xl font-bold text-white">Drop Shift</h3>
              <p className="text-red-200 text-sm mt-0.5">
                {fmtDate(selectedShiftToDrop.shift_date)} · {selectedShiftToDrop.shift_type?.toUpperCase()} · {selectedShiftToDrop.site_name || 'ALL SITES'}
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 border border-red-100 bg-red-50 rounded-xl">
                  <p className="mb-1 text-xs font-semibold text-red-400 uppercase">Supervisor</p>
                  <p className="text-sm font-bold text-red-900">{selectedShiftToDrop.supervisor_name || 'N/A'}</p>
                </div>
                <div className="p-3 border border-red-100 bg-red-50 rounded-xl">
                  <p className="mb-1 text-xs font-semibold text-red-400 uppercase">Time</p>
                  <p className="font-mono text-sm font-bold text-red-900">{selectedShiftToDrop.start_time} – {selectedShiftToDrop.end_time}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Reason for Dropping <span className="text-red-500">*</span>
                </label>
                <select
                  value={dropReason}
                  onChange={e => setDropReason(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-300"
                >
                  <option value="">— Select a reason —</option>
                  <option value="off">On My Off Day</option>
                  <option value="sick">Sickness / Medical</option>
                  <option value="emergency">Personal Emergency</option>
                  <option value="transport">Transport Issue</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {dropReason === 'other' && (
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    Please Explain
                  </label>
                  <textarea
                    value={dropDescription}
                    onChange={e => setDropDescription(e.target.value)}
                    rows={3}
                    placeholder="Provide more details…"
                    className="w-full px-4 py-3 text-sm border border-gray-200 resize-none rounded-xl focus:outline-none focus:ring-2 focus:ring-red-300"
                  />
                </div>
              )}

              <div className="flex gap-2 p-3 text-xs border bg-amber-50 border-amber-200 rounded-xl text-amber-700">
                <span>⚠️</span>
                <span>Dropping a shift is logged and visible to your supervisor. Only drop if absolutely necessary.</span>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => { setSelectedShiftToDrop(null); setDropReason(''); setDropDescription(''); }}
                  className="flex-1 py-3.5 font-semibold border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-sm text-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDropShift}
                  disabled={!dropReason || dropping}
                  className="flex-1 py-3.5 font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 text-sm shadow-sm"
                >
                  {dropping ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white rounded-full border-t-transparent animate-spin" />
                      Dropping…
                    </span>
                  ) : 'Confirm Drop'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
