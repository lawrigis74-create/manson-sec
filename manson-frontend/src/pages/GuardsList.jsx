'use client';

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { RefreshCw, Search, Users, AlertCircle, Download, Eye, Printer } from 'lucide-react';

// ── Axios instance with JWT ───────────────────────────────────────────────────
const api = axios.create();
api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('authToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Decode user from JWT ──────────────────────────────────────────────────────
function getUserFromToken() {
  try {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('authToken') ||
      sessionStorage.getItem('token') ||
      sessionStorage.getItem('authToken');
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      role:      payload.role      || payload.userRole  || 'guard',
      shift:     payload.shift     || payload.shift_type || '',
      full_name: payload.full_name || payload.name      || payload.firstName || '',
      staff_id:  payload.staff_id  || '',
    };
  } catch { return null; }
}

// ── Print helper ──────────────────────────────────────────────────────────────
function buildPrintHTML({ guards, filters, printedBy, title }) {
  const now      = new Date();
  const printedAt = now.toLocaleString('en-KE', { dateStyle: 'long', timeStyle: 'short' });
  const docRef   = `MSSL-RPT-${Date.now().toString(36).toUpperCase()}`;

  const active   = guards.filter(g => g.status === 'Active').length;
  const inactive = guards.filter(g => g.status === 'Inactive').length;
  const dayShift = guards.filter(g => (g.shift || '').toLowerCase() === 'day').length;
  const nightShift = guards.filter(g => (g.shift || '').toLowerCase() === 'night').length;

  const filterParts = [];
  if (filters.search)      filterParts.push(`Search: "${filters.search}"`);
  if (filters.status !== 'all') filterParts.push(`Status: ${filters.status}`);
  if (filters.shift !== 'all')  filterParts.push(`Shift: ${filters.shift.toUpperCase()}`);
  const filterSummary = filterParts.length ? filterParts.join(' &nbsp;|&nbsp; ') : 'None applied — showing all records';

  const summaryRows = `
    <tr><td>Total Guards</td><td><strong>${guards.length}</strong></td></tr>
    <tr><td>Active</td><td style="color:#166534"><strong>${active}</strong></td></tr>
    <tr><td>Inactive</td><td style="color:#dc2626"><strong>${inactive}</strong></td></tr>
    <tr><td>Day Shift</td><td><strong>${dayShift}</strong></td></tr>
    <tr><td>Night Shift</td><td><strong>${nightShift}</strong></td></tr>
  `;

  const tableHeaders = `<tr>
    <th>#</th>
    <th>Guard Name</th>
    <th>Role</th>
    <th>Staff ID</th>
    <th>Phone</th>
    <th>Shift</th>
    <th>Zone</th>
    <th>Status</th>
  </tr>`;

  const tableRows = guards.map((g, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${g.full_name}</strong></td>
      <td style="text-transform:capitalize">${g.role || 'guard'}</td>
      <td style="font-family:monospace">${g.staff_id || '—'}</td>
      <td style="font-family:monospace">${g.phone || '—'}</td>
      <td>
        <span style="
          display:inline-block;padding:2px 8px;border-radius:12px;font-size:10px;font-weight:700;
          background:${(g.shift||'').toLowerCase()==='night'?'#1e1b4b':'#fef9c3'};
          color:${(g.shift||'').toLowerCase()==='night'?'#c7d2fe':'#854d0e'};
        ">${(g.shift || 'N/A').toUpperCase()}</span>
      </td>
      <td>${g.zone || '—'}</td>
      <td>
        <span style="
          display:inline-block;padding:2px 8px;border-radius:12px;font-size:10px;font-weight:700;
          background:${g.status==='Active'?'#dcfce7':'#fee2e2'};
          color:${g.status==='Active'?'#166534':'#991b1b'};
        ">${g.status}</span>
      </td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>${title} - Manson Security</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #1a3a2a; background: #fff; padding: 28px 32px; }
    .header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; border-bottom: 3px solid #166534; padding-bottom: 14px; margin-bottom: 16px; }
    .header-left { display: flex; align-items: center; }
    .logo { height: 60px; width: auto; object-fit: contain; }
    .header-center { text-align: center; }
    .company-name { font-size: 17px; font-weight: 800; color: #166534; letter-spacing: 0.5px; line-height: 1.2; }
    .report-title { font-size: 11px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 1px; margin-top: 4px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 3px; padding: 3px 8px; display: inline-block; }
    .header-right { display: flex; justify-content: flex-end; align-items: center; }
    .meta-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f0fdf4; border: 1px solid #d1fae5; border-radius: 5px; padding: 8px 12px; margin-bottom: 14px; }
    .meta-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #6b7280; letter-spacing: 0.5px; }
    .meta-value { font-size: 11px; font-weight: 600; color: #166534; margin-top: 1px; }
    .filter-bar { font-size: 10px; color: #374151; background: #fefce8; border: 1px solid #fde68a; border-radius: 4px; padding: 5px 10px; margin-bottom: 12px; }
    .filter-bar strong { color: #92400e; }
    .section-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #6b7280; margin-bottom: 4px; margin-top: 12px; }
    .summary-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    .summary-table th, .summary-table td { border: 1px solid #d1fae5; padding: 5px 8px; font-size: 11px; }
    .summary-table th { background: #f0fdf4; color: #166534; font-weight: 700; font-size: 10px; text-transform: uppercase; }
    table.main { width: 100%; border-collapse: collapse; table-layout: auto; }
    table.main th { background: #166534; color: #fff; font-weight: 700; font-size: 10px; text-transform: uppercase; letter-spacing: 0.4px; padding: 7px 8px; border: 1px solid #14532d; white-space: nowrap; }
    table.main td { border: 1px solid #d1fae5; padding: 5px 8px; font-size: 11px; color: #1a3a2a; word-break: break-word; vertical-align: top; }
    table.main tbody tr:nth-child(even) td { background: #f0fdf4; }
    .footer { margin-top: 28px; border-top: 1px solid #d1fae5; padding-top: 16px; }
    .disclaimer { font-size: 9px; color: #6b7280; font-style: italic; background: #fafafa; border: 1px solid #e5e7eb; border-radius: 4px; padding: 6px 10px; margin-bottom: 16px; line-height: 1.5; }
    .disclaimer strong { color: #374151; font-style: normal; }
    .sig-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .sig-box { border: 1px dashed #9ca3af; border-radius: 4px; padding: 10px 12px; text-align: center; }
    .sig-line { border-top: 1px solid #374151; margin: 28px 8px 6px; }
    .sig-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #374151; letter-spacing: 0.5px; }
    .sig-sub { font-size: 8px; color: #6b7280; margin-top: 2px; }
    .page-footer { margin-top: 16px; display: flex; justify-content: space-between; font-size: 9px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 8px; }
    .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-35deg); font-size: 64px; color: rgba(22,101,52,0.04); font-weight: 900; pointer-events: none; z-index: -1; letter-spacing: 4px; }
    @media print { body { padding: 16px 20px; } }
  </style>
</head>
<body>
  <div class="watermark">MANSON SECURITY</div>

  <div class="header">
    <div class="header-left">
      <img src="/logo.png" alt="Logo" class="logo" onerror="this.style.display='none'" />
    </div>
    <div class="header-center">
      <div class="company-name">MANSON SECURITY SERVICES LTD</div>
      <div class="report-title">${title}</div>
    </div>
    <div class="header-right"></div>
  </div>

  <div class="meta-strip">
    <div class="meta-item"><div class="meta-label">Report Period</div><div class="meta-value">As at ${now.toLocaleDateString('en-KE', { dateStyle: 'long' })}</div></div>
    <div class="meta-item"><div class="meta-label">Printed By</div><div class="meta-value">${printedBy}</div></div>
    <div class="meta-item"><div class="meta-label">Date &amp; Time</div><div class="meta-value">${printedAt}</div></div>
    <div class="meta-item"><div class="meta-label">Document Ref</div><div class="meta-value">${docRef}</div></div>
  </div>

  <div class="filter-bar"><strong>Applied Filters:</strong> ${filterSummary}</div>

  <div class="section-label">Summary Overview</div>
  <table class="summary-table">
    <thead><tr><th>Metric</th><th>Value</th></tr></thead>
    <tbody>${summaryRows}</tbody>
  </table>

  <div class="section-label">Detailed Statement</div>
  <table class="main">
    <thead>${tableHeaders}</thead>
    <tbody>${tableRows || '<tr><td colspan="8" style="text-align:center;padding:16px;color:#6b7280;">No records match the selected filters.</td></tr>'}</tbody>
  </table>

  <div class="footer">
    <div class="disclaimer">
      <strong>DISCLAIMER:</strong> This report is generated from the Manson Security Services Ltd management system and reflects data as at the time of printing.
      The information contained herein is confidential and intended solely for authorised personnel. Any reproduction, distribution, or use of this document
      without prior written authorisation is strictly prohibited. Figures are subject to audit and may be revised.
    </div>
    <div class="sig-row">
      <div class="sig-box"><div class="sig-line"></div><div class="sig-label">Prepared By</div><div class="sig-sub">Name &amp; Signature / Date</div></div>
      <div class="sig-box"><div class="sig-line"></div><div class="sig-label">Reviewed &amp; Approved By</div><div class="sig-sub">Management Official Stamp</div></div>
      <div class="sig-box"><div class="sig-line"></div><div class="sig-label">Director / Authorised Officer</div><div class="sig-sub">Official Signature &amp; Seal</div></div>
    </div>
    <div class="page-footer">
      <span>MSSL-EXEC-RPT | Confidential</span>
      <span>Generated: ${printedAt}</span>
      <span>© ${now.getFullYear()} Manson Security Services Ltd. All rights reserved.</span>
    </div>
  </div>

  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`;
}

// ── Component ─────────────────────────────────────────────────────────────────
const GuardsList = () => {
  const [searchTerm,   setSearchTerm]   = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [shiftFilter,  setShiftFilter]  = useState('all');
  const [sortField,    setSortField]    = useState('full_name');
  const [sortDirection,setSortDirection]= useState('asc');
  const [currentPage,  setCurrentPage]  = useState(1);
  const itemsPerPage = 15;

  const userInfo = useMemo(() => getUserFromToken(), []);

  const { data: guards = [], isLoading, error, refetch } = useQuery({
    queryKey: ['guards'],
    queryFn: async () => {
      const res = await api.get('/api/users');
      const raw = Array.isArray(res.data) ? res.data : res.data?.data || [];
      return raw
        .filter(u => (u.role || '').toLowerCase() === 'guard' || u.role_id === 65)
        .map(u => ({
          id:        u.staff_id || u.id,
          full_name: u.name || `${u.first_name || ''} ${u.surname || ''}`.trim() || 'Unnamed',
          staff_id:  u.staff_id,
          phone:     u.phone,
          shift:     u.shift_type || 'N/A',
          role:      u.role || 'guard',
          status:    u.is_active === 1 || u.status === 'approved' ? 'Active' : 'Inactive',
          zone:      u.zone,
        }));
    },
    retry: 1,
    staleTime: 2 * 60 * 1000,
  });

  const filteredAndSortedGuards = useMemo(() => {
    let result = [...guards];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(g =>
        (g.full_name || '').toLowerCase().includes(term) ||
        (g.staff_id  || '').toString().toLowerCase().includes(term) ||
        (g.phone     || '').toString().includes(term)
      );
    }
    if (statusFilter !== 'all') {
      result = result.filter(g => (g.status || '').toLowerCase() === statusFilter.toLowerCase());
    }
    if (shiftFilter !== 'all') {
      result = result.filter(g => (g.shift || '').toLowerCase() === shiftFilter.toLowerCase());
    }
    result.sort((a, b) => {
      const valA = (a[sortField] || '').toString().toLowerCase();
      const valB = (b[sortField] || '').toString().toLowerCase();
      return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    return result;
  }, [guards, searchTerm, statusFilter, shiftFilter, sortField, sortDirection]);

  const totalPages      = Math.ceil(filteredAndSortedGuards.length / itemsPerPage);
  const paginatedGuards = filteredAndSortedGuards.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSort = (field) => {
    if (sortField === field) setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDirection('asc'); }
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    const headers = ['Name', 'Role', 'Shift', 'Staff ID', 'Phone', 'Zone', 'Status'];
    const rows = filteredAndSortedGuards.map(g => [
      g.full_name, g.role, (g.shift || 'N/A').toUpperCase(),
      g.staff_id, g.phone, g.zone || 'N/A', g.status,
    ]);
    const csv  = [headers, ...rows].map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `guards_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const html = buildPrintHTML({
      guards: filteredAndSortedGuards,
      filters: { search: searchTerm, status: statusFilter, shift: shiftFilter },
      printedBy: userInfo?.full_name || userInfo?.staff_id || 'System User',
      title: displayTitle,
    });
    const win = window.open('', '_blank', 'width=1000,height=700');
    win.document.write(html);
    win.document.close();
  };

  const isAdminOrDirector =
    userInfo?.role === 'admin' || userInfo?.role === 'director' || userInfo?.role === 'supervisor';

  const displayTitle = isAdminOrDirector
    ? 'Security Guards Register'
    : `${(userInfo?.shift || 'Current').toUpperCase()} Shift Guards`;

  const SkeletonRow = () => (
    <tr className="animate-pulse">
      {[3, 1, 2, 2, 2, 2, 2, 1].map((w, i) => (
        <td key={i} className="px-6 py-5">
          <div className={`h-4 bg-gray-200 rounded w-${w}/4`} />
        </td>
      ))}
    </tr>
  );

  if (error) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-6">
        <div className="max-w-md p-10 text-center bg-white shadow-sm rounded-3xl">
          <AlertCircle size={64} className="mx-auto mb-4 text-red-500" />
          <h3 className="mb-2 text-2xl font-semibold text-green-800">Connection Error</h3>
          <p className="mb-2 text-green-700">Unable to load guards data.</p>
          <p className="mb-6 font-mono text-sm text-red-500">{error.message}</p>
          <button onClick={() => refetch()} className="px-8 py-3 text-white bg-green-700 hover:bg-green-800 rounded-2xl">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      <div className="p-6 mx-auto space-y-6 max-w-7xl">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-green-800">{displayTitle}</h1>
            <p className="mt-1 text-green-700">
              Showing {paginatedGuards.length} of {filteredAndSortedGuards.length} guards
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handlePrint}
              disabled={filteredAndSortedGuards.length === 0}
              className="flex items-center gap-2 px-5 py-3 text-white transition-colors bg-green-700 rounded-2xl hover:bg-green-800 disabled:opacity-50"
            >
              <Printer size={18} /> Print Report
            </button>
            <button
              onClick={exportToCSV}
              disabled={filteredAndSortedGuards.length === 0}
              className="flex items-center gap-2 px-5 py-3 bg-white border border-gray-300 rounded-2xl hover:bg-gray-50 disabled:opacity-50"
            >
              <Download size={18} /> Export CSV
            </button>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 px-5 py-3 bg-white border border-gray-300 rounded-2xl hover:bg-gray-50"
            >
              <RefreshCw size={18} /> Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 text-green-600" size={20} />
            <input
              type="text"
              placeholder="Search by name, staff ID or phone..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full py-3 pl-12 bg-white border border-gray-300 rounded-2xl focus:ring-2 focus:ring-green-600 focus:border-transparent"
            />
          </div>

          {/* Shift Filter */}
          <select
            value={shiftFilter}
            onChange={(e) => { setShiftFilter(e.target.value); setCurrentPage(1); }}
            className="px-5 py-3 bg-white border border-gray-300 rounded-2xl focus:ring-2 focus:ring-green-600"
          >
            <option value="all">All Shifts</option>
            <option value="day">🌤 Day Shift</option>
            <option value="night">🌙 Night Shift</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="px-5 py-3 bg-white border border-gray-300 rounded-2xl focus:ring-2 focus:ring-green-600"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Active filter chips */}
        {(shiftFilter !== 'all' || statusFilter !== 'all' || searchTerm) && (
          <div className="flex flex-wrap gap-2 -mt-2">
            {searchTerm && (
              <span className="flex items-center gap-1 px-3 py-1 text-xs text-green-800 bg-green-100 rounded-full">
                Search: "{searchTerm}"
                <button onClick={() => { setSearchTerm(''); setCurrentPage(1); }} className="ml-1 hover:text-red-500">×</button>
              </span>
            )}
            {shiftFilter !== 'all' && (
              <span className="flex items-center gap-1 px-3 py-1 text-xs text-purple-800 bg-purple-100 rounded-full">
                {shiftFilter === 'day' ? '🌤' : '🌙'} {shiftFilter.toUpperCase()} Shift
                <button onClick={() => { setShiftFilter('all'); setCurrentPage(1); }} className="ml-1 hover:text-red-500">×</button>
              </span>
            )}
            {statusFilter !== 'all' && (
              <span className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full ${statusFilter === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {statusFilter}
                <button onClick={() => { setStatusFilter('all'); setCurrentPage(1); }} className="ml-1 hover:text-red-500">×</button>
              </span>
            )}
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden bg-white border border-gray-100 shadow-sm rounded-3xl">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'Guard Name', field: 'full_name' },
                    { label: 'Role',       field: 'role'      },
                    { label: 'Shift',      field: 'shift'     },
                    { label: 'Staff ID',   field: null        },
                    { label: 'Phone',      field: null        },
                    { label: 'Zone',       field: null        },
                    { label: 'Status',     field: 'status'   },
                    { label: 'Actions',    field: null        },
                  ].map(({ label, field }) => (
                    <th
                      key={label}
                      onClick={field ? () => handleSort(field) : undefined}
                      className={`px-6 py-5 text-left text-sm font-semibold text-green-800 whitespace-nowrap
                        ${field ? 'cursor-pointer hover:bg-gray-100 select-none' : ''}
                        ${label === 'Actions' ? 'text-right' : ''}`}
                    >
                      {label}
                      {field && sortField === field && (
                        <span className="ml-1 text-green-600">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading
                  ? Array(8).fill(0).map((_, i) => <SkeletonRow key={i} />)
                  : paginatedGuards.map((guard, i) => (
                    <tr key={guard.id || i} className="hover:bg-[#f8faf8] transition-colors">
                      <td className="px-6 py-5 font-semibold text-green-800">{guard.full_name}</td>
                      <td className="px-6 py-5">
                        <span className="px-4 py-1.5 text-xs font-semibold rounded-2xl bg-emerald-100 text-emerald-700 capitalize">
                          {guard.role}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-4 py-1.5 text-xs font-semibold rounded-2xl ${
                          (guard.shift || '').toLowerCase() === 'night'
                            ? 'bg-indigo-950 text-indigo-200'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {(guard.shift || '').toLowerCase() === 'night' ? '🌙' : '🌤'} {(guard.shift || 'N/A').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-5 font-mono text-sm text-green-700">{guard.staff_id || '—'}</td>
                      <td className="px-6 py-5 font-mono text-sm text-green-700">{guard.phone || '—'}</td>
                      <td className="px-6 py-5 text-sm text-green-700">{guard.zone || '—'}</td>
                      <td className="px-6 py-5">
                        <span className={`px-4 py-1.5 text-xs font-medium rounded-2xl ${
                          guard.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {guard.status}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button className="flex items-center gap-1 ml-auto font-medium text-green-700 transition-colors hover:text-green-900">
                          <Eye size={16} /> View
                        </button>
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>

          {!isLoading && filteredAndSortedGuards.length === 0 && (
            <div className="p-20 text-center">
              <Users size={80} className="mx-auto mb-4 text-gray-300" />
              <h3 className="text-xl font-medium text-green-800">No guards found</h3>
              <p className="mt-1 text-green-600">Try adjusting your search or filters</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 disabled:opacity-40"
            >←</button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
              .reduce((acc, p, idx, arr) => {
                if (idx > 0 && arr[idx - 1] !== p - 1) acc.push('…');
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === '…'
                  ? <span key={`e-${i}`} className="px-2 py-2 text-gray-400">…</span>
                  : <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      className={`px-4 py-2 rounded-xl ${
                        currentPage === p ? 'bg-green-700 text-white' : 'bg-white border border-gray-300 hover:bg-gray-50'
                      }`}
                    >{p}</button>
              )
            }

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 disabled:opacity-40"
            >→</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default GuardsList;
