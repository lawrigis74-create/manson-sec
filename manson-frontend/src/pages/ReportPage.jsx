import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
  Users, Clock, DollarSign, AlertTriangle, FileText,
  BarChart3, BadgeCheck, Calendar, TrendingUp, RefreshCw, Printer, Briefcase, PalmtreeIcon,
  Eye, Shield,
} from 'lucide-react';

// ─────────────────────────────────────────────
// API  — always resolves to http://localhost:5001/api
// ─────────────────────────────────────────────
const rawBase = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
const BASE_URL = rawBase.endsWith('/api')
  ? rawBase
  : `${rawBase.replace(/\/$/, '')}/api`;

const api = axios.create({ baseURL: BASE_URL });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const today = new Date().toISOString().split('T')[0];
const DEFAULT_START_DATE = '2026-04-01';

const createInitialFilterState        = () => ({ status: '', search: '', startDate: DEFAULT_START_DATE, endDate: today });
const createInitialAdvanceFilterState = () => ({ status: '', search: '', startDate: DEFAULT_START_DATE, endDate: today, paymentMethod: '', bankName: '' });
const createInitialVisitorFilterState = () => ({ status: '', search: '', startDate: DEFAULT_START_DATE, endDate: today, hostOffice: '' });
const createInitialShiftRosterFilterState = () => ({ status: '', search: '', startDate: DEFAULT_START_DATE, endDate: today, shiftType: '' });
const createInitialAssignmentFilterState  = () => ({ status: '', search: '', startDate: DEFAULT_START_DATE, endDate: today, county: '', shiftType: '' });
const createInitialLeavesFilterState  = () => ({ status: '', search: '', startDate: DEFAULT_START_DATE, endDate: today, leaveType: '' });
const createInitialGuardsFilterState  = () => ({ status: '', search: '', shiftType: '' });

const BANK_OPTIONS = [
  'Equity Bank', 'KCB (Kenya Commercial Bank)', 'Absa Bank', 'Standard Chartered Bank', 'NCBA',
];

const HOST_OFFICE_OPTIONS = [
  'Director Office', 'HR Office', 'Accounts Office', 'Admin', 'Operations Office', 'Main Lobby Office',
];

const KENYA_COUNTIES = [
  'Baringo','Bomet','Bungoma','Busia','Elgeyo-Marakwet','Embu','Garissa',
  'Homa Bay','Isiolo','Kajiado','Kakamega','Kericho','Kiambu','Kilifi',
  'Kirinyaga','Kisii','Kisumu','Kitui','Kwale','Laikipia','Lamu','Machakos',
  'Makueni','Mandera','Marsabit','Meru','Migori','Mombasa',"Murang'a",
  'Nairobi','Nakuru','Nandi','Narok','Nyamira','Nyandarua','Nyeri',
  'Samburu','Siaya','Taita-Taveta','Tana River','Tharaka-Nithi','Trans Nzoia',
  'Turkana','Uasin Gishu','Vihiga','Wajir','West Pokot',
];

// ─────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────
const buildQueryParams = (filterData) => {
  const params = new URLSearchParams();
  Object.entries(filterData).forEach(([k, v]) => { if (v != null && v !== '') params.append(k, v); });
  return params.toString();
};

const formatDateTime = (dateValue, format = 'time') => {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) return '—';
  if (format === 'time')     return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (format === 'datetime') return date.toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString('en-GB');
};

const applyClientFilters = (data, filters, searchFields) => {
  let result = Array.isArray(data) ? [...data] : [];
  if (filters.status) {
    const f = filters.status.toLowerCase().trim();
    result = result.filter((item) => (item.status || '').toString().toLowerCase().trim() === f);
  }
  if (filters.search?.trim()) {
    const term = filters.search.toLowerCase().trim();
    result = result.filter((item) => searchFields.some((field) => (field(item) || '').toString().toLowerCase().includes(term)));
  }
  return result;
};

const applyAdvanceFilters = (data, filters) => {
  let result = applyClientFilters(data, filters, [
    (i) => i.staff_id || i.staffID,
    (i) => i.submittedBy,
    (i) => i.staff_name,
    (i) => i.phone,
    (i) => i.bankName,
    (i) => i.accountNumber,
  ]);
  if (filters.paymentMethod) {
    const f = filters.paymentMethod.toLowerCase().trim();
    result = result.filter((i) => (i.paymentMethod || '').toLowerCase().trim() === f);
  }
  if (filters.bankName) {
    const f = filters.bankName.toLowerCase().trim();
    result = result.filter((i) => (i.bankName || '').toLowerCase().trim() === f);
  }
  return result;
};

const applyVisitorFilters = (data, filters) => {
  let result = applyClientFilters(data, filters, [
    (i) => i.name, (i) => i.purpose, (i) => i.visitedStaff, (i) => i.host_office,
  ]);
  if (filters.hostOffice) {
    const f = filters.hostOffice.toLowerCase().trim();
    result = result.filter((i) => (i.host_office || i.visitedStaff || '').toLowerCase().trim() === f);
  }
  return result;
};

const applyShiftRosterFilters = (data, filters) => {
  let result = applyClientFilters(data, filters, [
    (i) => i.shift_id, (i) => i.site_id, (i) => i.shift_type, (i) => i.created_by, (i) => i.status,
  ]);
  if (filters.shiftType) {
    const f = filters.shiftType.toLowerCase().trim();
    result = result.filter((i) => (i.shift_type || '').toLowerCase().trim() === f);
  }
  return result;
};

const applyAssignmentFilters = (data, filters) => {
  let result = applyClientFilters(data, filters, [
    (i) => i.staff_id, (i) => i.staff_name, (i) => i.zone,
    (i) => i.county,   (i) => i.shift_type, (i) => i.assigned_by, (i) => i.notes,
  ]);
  if (filters.county) {
    const f = filters.county.toLowerCase().trim();
    result = result.filter((i) => (i.county || '').toLowerCase().trim() === f);
  }
  if (filters.shiftType) {
    const f = filters.shiftType.toLowerCase().trim();
    result = result.filter((i) => (i.shift_type || '').toLowerCase().trim() === f);
  }
  return result;
};

const applyLeavesFilters = (data, filters) => {
  let result = applyClientFilters(data, filters, [
    (i) => i.staff_id, (i) => i.staff_name, (i) => i.leave_type, (i) => i.reason,
  ]);
  if (filters.leaveType) {
    const f = filters.leaveType.toLowerCase().trim();
    result = result.filter((i) => (i.leave_type || '').toLowerCase().trim() === f);
  }
  return result;
};

const applyGuardsFilters = (data, filters) => {
  let result = Array.isArray(data) ? [...data] : [];
  if (filters.status && filters.status !== 'all') {
    result = result.filter((g) => (g.status || '').toLowerCase() === filters.status.toLowerCase());
  }
  if (filters.shiftType && filters.shiftType !== 'all') {
    result = result.filter((g) => (g.shift || '').toLowerCase() === filters.shiftType.toLowerCase());
  }
  if (filters.search?.trim()) {
    const term = filters.search.toLowerCase().trim();
    result = result.filter((g) =>
      (g.full_name || '').toLowerCase().includes(term) ||
      (g.staff_id  || '').toString().toLowerCase().includes(term) ||
      (g.phone     || '').toString().includes(term)
    );
  }
  return result;
};

const formatFilterSummary = (filters) => {
  const parts = [];
  if (filters.search)        parts.push(`Search: ${filters.search}`);
  if (filters.status)        parts.push(`Status: ${filters.status}`);
  if (filters.paymentMethod) parts.push(`Payment: ${filters.paymentMethod}`);
  if (filters.bankName)      parts.push(`Bank: ${filters.bankName}`);
  if (filters.hostOffice)    parts.push(`Host Office: ${filters.hostOffice}`);
  if (filters.shiftType)     parts.push(`Shift Type: ${filters.shiftType}`);
  if (filters.county)        parts.push(`County: ${filters.county}`);
  if (filters.leaveType)     parts.push(`Leave Type: ${filters.leaveType}`);
  if (filters.startDate || filters.endDate)
    parts.push(`Period: ${filters.startDate || 'Any'} to ${filters.endDate || 'Any'}`);
  return parts.length ? parts.join(' | ') : 'All records (no filters applied)';
};

// ─────────────────────────────────────────────
// PRINT HTML BUILDER
// ─────────────────────────────────────────────
const buildPrintHTML = ({
  title, filterSummary, tableHeaders, tableRows,
  totalSection = '', summaryRows = '', startDate, endDate, printedBy = 'Administrator',
}) => {
  const printedAt  = new Date().toLocaleString('en-GB');
  const periodLabel = (startDate && endDate) ? `${startDate} to ${endDate}` : 'All Periods';
  const qrData = encodeURIComponent(`MSSL Report | ${title} | Period: ${periodLabel} | Printed: ${printedAt}`);
  const qrUrl  = `https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=${qrData}`;

  return `<!DOCTYPE html>
<html>
<head>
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
    .qr-wrap { text-align: center; }
    .qr-wrap img { width: 80px; height: 80px; display: block; border: 1px solid #d1fae5; border-radius: 4px; }
    .qr-label { font-size: 8px; color: #6b7280; margin-top: 2px; text-align: center; }
    .meta-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f0fdf4; border: 1px solid #d1fae5; border-radius: 5px; padding: 8px 12px; margin-bottom: 14px; }
    .meta-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #6b7280; letter-spacing: 0.5px; }
    .meta-value { font-size: 11px; font-weight: 600; color: #166534; margin-top: 1px; }
    .filter-bar { font-size: 10px; color: #374151; background: #fefce8; border: 1px solid #fde68a; border-radius: 4px; padding: 5px 10px; margin-bottom: 12px; }
    .filter-bar strong { color: #92400e; }
    .section-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #6b7280; margin-bottom: 4px; margin-top: 12px; }
    .summary-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    .summary-table th, .summary-table td { border: 1px solid #d1fae5; padding: 5px 8px; font-size: 11px; }
    .summary-table th { background: #f0fdf4; color: #166534; font-weight: 700; font-size: 10px; text-transform: uppercase; }
    .summary-table td { color: #1a3a2a; }
    table.main { width: 100%; border-collapse: collapse; table-layout: auto; }
    table.main th { background: #166534; color: #fff; font-weight: 700; font-size: 10px; text-transform: uppercase; letter-spacing: 0.4px; padding: 7px 8px; border: 1px solid #14532d; white-space: nowrap; }
    table.main td { border: 1px solid #d1fae5; padding: 5px 8px; font-size: 11px; color: #1a3a2a; word-break: break-word; vertical-align: top; }
    table.main tbody tr:nth-child(even) td { background: #f0fdf4; }
    .total-row { font-size: 12px; font-weight: 800; text-align: right; color: #166534; padding: 8px 0; border-top: 2px solid #166534; margin: 10px 0; }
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
    @media print { body { padding: 16px 20px; } .no-print { display: none; } }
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
    <div class="header-right">
      <div class="qr-wrap">
        <img src="${qrUrl}" alt="QR Code" />
        <div class="qr-label">Scan to verify</div>
      </div>
    </div>
  </div>
  <div class="meta-strip">
    <div class="meta-item"><div class="meta-label">Report Period</div><div class="meta-value">${periodLabel}</div></div>
    <div class="meta-item"><div class="meta-label">Printed By</div><div class="meta-value">${printedBy}</div></div>
    <div class="meta-item"><div class="meta-label">Date &amp; Time</div><div class="meta-value">${printedAt}</div></div>
    <div class="meta-item"><div class="meta-label">Document Ref</div><div class="meta-value">MSSL-RPT-${Date.now().toString(36).toUpperCase()}</div></div>
  </div>
  <div class="filter-bar"><strong>Applied Filters:</strong> ${filterSummary}</div>
  ${summaryRows ? `
  <div class="section-label">Summary Overview</div>
  <table class="summary-table">
    <thead><tr><th>Metric</th><th>Value</th></tr></thead>
    <tbody>${summaryRows}</tbody>
  </table>` : ''}
  ${totalSection}
  <div class="section-label">Detailed Statement</div>
  <table class="main">
    <thead>${tableHeaders}</thead>
    <tbody>${tableRows || '<tr><td colspan="99" style="text-align:center;padding:16px;color:#6b7280;">No records match the selected filters.</td></tr>'}</tbody>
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
      <span>© ${new Date().getFullYear()} Manson Security Services Ltd. All rights reserved.</span>
    </div>
  </div>
  <script>window.onload = function() { window.print(); window.close(); }</script>
</body>
</html>`;
};

// ─────────────────────────────────────────────
// PRINT CONTENT PER TAB
// ─────────────────────────────────────────────
const normalizeClient = (client) => ({
  clientId:      client.client_id != null ? client.client_id : client.site_id || '—',
  companyName:   client.company_name || '—',
  contactPerson: client.contact_name || client.contact_person || client.contactPerson || '—',
  phone:         client.phone || client.primary_phone || client.phone_number || '—',
  contractValue: client.total_amount ?? client.base_amount ?? client.contract_value ?? 0,
  status:        client.status || 'inactive',
  siteId:        client.site_id || '—',
  location:      client.property_location || client.address || '—',
});

const buildPrintContent = ({
  activeTab, summary,
  advancesData, incidentsData, obData, attendanceData,
  visitorsData, guardApplicationsData, shiftRosterData, clientsData,
  assignmentsData, leavesData, guardsData,
  filters,
}) => {
  switch (activeTab) {
    case 'advances': {
      const d       = applyAdvanceFilters(advancesData, filters);
      const total   = d.reduce((s, i) => s + parseFloat(i.amount || 0), 0);
      const pending = d.filter(i => (i.status || '').toLowerCase() === 'pending').length;
      const approved= d.filter(i => (i.status || '').toLowerCase() === 'approved').length;
      const mpesa   = d.filter(i => (i.paymentMethod || '').toLowerCase() === 'mpesa').length;
      const bank    = d.filter(i => (i.paymentMethod || '').toLowerCase() === 'bank').length;
      return {
        title: 'STAFF ADVANCES AUDIT REPORT',
        summaryRows: `<tr><td>Total Records</td><td>${d.length}</td></tr><tr><td>Total Amount (KES)</td><td>${total.toLocaleString()}</td></tr><tr><td>Pending</td><td>${pending}</td></tr><tr><td>Approved</td><td>${approved}</td></tr><tr><td>M-Pesa Payments</td><td>${mpesa}</td></tr><tr><td>Bank Transfers</td><td>${bank}</td></tr>`,
        totalSection: `<div class="total-row">TOTAL COMPILATION VALUE: KES ${total.toLocaleString()}</div>`,
        tableHeaders: `<tr><th>Staff ID</th><th>Submitted By</th><th>Amount (KES)</th><th>Payment Method</th><th>Phone / Bank</th><th>Bank Name</th><th>Target Month</th><th>Status</th><th>Date Logged</th></tr>`,
        tableRows: d.map((adv) => {
          const isBank = (adv.paymentMethod || '').toLowerCase() === 'bank';
          return `<tr><td>${adv.staff_id || adv.staffID || '—'}</td><td>${adv.submittedBy || 'N/A'}</td><td>${Number(adv.amount || 0).toLocaleString()}</td><td>${(adv.paymentMethod || '—').toUpperCase()}</td><td>${isBank ? (adv.accountNumber || '—') : (adv.phone || '—')}</td><td>${isBank ? (adv.bankName || '—') : '—'}</td><td>${adv.advance_month && adv.advance_year ? `${adv.advance_month}/${adv.advance_year}` : '—'}</td><td>${(adv.status || 'PENDING').toUpperCase()}</td><td>${adv.submittedAt || adv.applicationDate ? new Date(adv.submittedAt || adv.applicationDate).toLocaleDateString('en-GB') : '—'}</td></tr>`;
        }).join(''),
      };
    }
    case 'incidents': {
      const d    = applyClientFilters(incidentsData, filters, [(i) => i.id, (i) => i.incident_type || i.type, (i) => i.description || i.title, (i) => i.location]);
      const open = d.filter(i => (i.status || '').toLowerCase() === 'pending').length;
      const res  = d.filter(i => (i.status || '').toLowerCase() === 'resolved').length;
      return {
        title: 'EXECUTIVE INCIDENT REPORT SUMMARY',
        summaryRows: `<tr><td>Total Incidents</td><td>${d.length}</td></tr><tr><td>Open / Pending</td><td>${open}</td></tr><tr><td>Resolved</td><td>${res}</td></tr>`,
        tableHeaders: `<tr><th>Incident ID</th><th>Type</th><th>Description</th><th>Location</th><th>Status</th><th>Reported On</th></tr>`,
        tableRows: d.map((inc) => `<tr><td>${inc.id || '—'}</td><td>${inc.incident_type || inc.type || '—'}</td><td>${inc.description || inc.title || '—'}</td><td>${inc.location || '—'}</td><td>${(inc.status || 'PENDING').toUpperCase()}</td><td>${inc.incident_date || inc.created_at ? new Date(inc.incident_date || inc.created_at).toLocaleString('en-GB') : '—'}</td></tr>`).join(''),
      };
    }
    case 'patrols':
      return {
        title: 'PATROL & OCCURRENCE BOOK (OB) COMPLIANCE LOG',
        summaryRows: `<tr><td>Total Patrol Reports</td><td>${(obData || []).length}</td></tr>`,
        tableHeaders: `<tr><th>Report ID</th><th>Assigned Staff</th><th>Location</th><th>Description</th><th>Timestamp</th></tr>`,
        tableRows: (obData || []).map((r) => `<tr><td>${r.id || '—'}</td><td>${r.staffName || r.staff_id || '—'}</td><td>${r.location || '—'}</td><td>${r.description || '—'}</td><td>${r.createdAt ? new Date(r.createdAt).toLocaleString('en-GB') : '—'}</td></tr>`).join(''),
      };
    case 'attendance': {
      const d       = attendanceData || [];
      const present = d.filter(r => (r.status || '').toLowerCase() === 'present').length;
      const absent  = d.filter(r => (r.status || '').toLowerCase() === 'absent').length;
      const fmtT    = (t) => { if (!t) return '—'; const p = t.toString().split(':'); return p.length >= 2 ? `${p[0]}:${p[1]}` : t; };
      const dur     = (i, o) => { if (!i || !o) return '—'; const toM = (t) => { const p = t.toString().split(':'); return parseInt(p[0]) * 60 + parseInt(p[1]); }; let d = toM(o) - toM(i); if (d < 0) d += 1440; return d > 0 ? `${Math.floor(d/60).toString().padStart(2,'0')}:${(d%60).toString().padStart(2,'0')}` : '—'; };
      return {
        title: 'STAFF ATTENDANCE & ROLL-CALL ARCHIVE',
        summaryRows: `<tr><td>Total Records</td><td>${d.length}</td></tr><tr><td>Present</td><td>${present}</td></tr><tr><td>Absent</td><td>${absent}</td></tr>`,
        tableHeaders: `<tr><th>Staff ID</th><th>Date</th><th>Status</th><th>Check In</th><th>Check Out</th><th>Duration</th><th>Notes</th></tr>`,
        tableRows: d.map((r) => { const ci = r.check_in || r.checkInTime; const co = r.check_out || r.checkOutTime; return `<tr><td>${r.staff_id || '—'}</td><td>${r.date ? new Date(r.date).toLocaleDateString('en-GB') : '—'}</td><td>${(r.status || '—').toUpperCase()}</td><td>${fmtT(ci)}</td><td>${fmtT(co)}</td><td>${dur(ci, co)}</td><td>${r.notes || '—'}</td></tr>`; }).join(''),
      };
    }
    case 'visitors': {
      const d = applyVisitorFilters(visitorsData, filters);
      return {
        title: 'VISITOR ACCESS REGISTRATION ARCHIVE',
        summaryRows: `<tr><td>Total Visitors</td><td>${d.length}</td></tr>`,
        tableHeaders: `<tr><th>Visitor Name</th><th>Purpose</th><th>Host Office</th><th>Check In</th><th>Check Out</th><th>Status</th></tr>`,
        tableRows: d.map((v) => `<tr><td>${v.name || '—'}</td><td>${v.purpose || '—'}</td><td>${v.host_office || v.visitedStaff || '—'}</td><td>${v.checkIn ? new Date(v.checkIn).toLocaleString('en-GB') : '—'}</td><td>${v.checkOut ? new Date(v.checkOut).toLocaleString('en-GB') : 'Still Inside'}</td><td>${((v.status || '').toLowerCase().includes('out') || v.status === 'completed') ? 'CHECKED OUT' : 'CHECKED IN'}</td></tr>`).join(''),
      };
    }
    case 'guardApplications': {
      const apps = Array.isArray(guardApplicationsData) ? guardApplicationsData : (guardApplicationsData?.data || []);
      return {
        title: 'GUARD APPLICATIONS RECRUITMENT REPORT',
        summaryRows: `<tr><td>Total Applications</td><td>${apps.length}</td></tr><tr><td>Pending Review</td><td>${apps.filter(a => (a.status || '').toLowerCase() === 'pending').length}</td></tr><tr><td>Approved</td><td>${apps.filter(a => (a.status || '').toLowerCase() === 'approved').length}</td></tr>`,
        tableHeaders: `<tr><th>Applicant ID</th><th>Full Name</th><th>Phone</th><th>Applied On</th><th>Status</th></tr>`,
        tableRows: apps.map((app) => `<tr><td>${app.applicantId || app.id || '—'}</td><td>${app.fullName || `${app.first_name || ''} ${app.last_name || ''}`}</td><td>${app.phone || app.phone_number || '—'}</td><td>${app.created_at ? new Date(app.created_at).toLocaleDateString('en-GB') : '—'}</td><td>${(app.status || 'PENDING').toUpperCase()}</td></tr>`).join(''),
      };
    }
    case 'shiftRoster': {
      const d = applyShiftRosterFilters(shiftRosterData, filters);
      return {
        title: 'SHIFT ROSTER & DEPLOYMENT SCHEDULE',
        summaryRows: `<tr><td>Total Shifts</td><td>${d.length}</td></tr><tr><td>Day Shifts</td><td>${d.filter(s => (s.shift_type || '').toLowerCase() === 'dayshift').length}</td></tr><tr><td>Night Shifts</td><td>${d.filter(s => (s.shift_type || '').toLowerCase() === 'nightshift').length}</td></tr>`,
        tableHeaders: `<tr><th>Shift ID</th><th>Site ID</th><th>Shift Date</th><th>Start Time</th><th>End Time</th><th>Shift Type</th><th>Created By</th><th>Status</th></tr>`,
        tableRows: d.map((s) => `<tr><td>${s.shift_id || '—'}</td><td>${s.site_id || '—'}</td><td>${s.shift_date ? new Date(s.shift_date).toLocaleDateString('en-GB') : '—'}</td><td>${s.start_time || '—'}</td><td>${s.end_time || '—'}</td><td>${(s.shift_type || '—').toUpperCase()}</td><td>${s.created_by || '—'}</td><td>${(s.status || '—').toUpperCase()}</td></tr>`).join(''),
      };
    }
    case 'clients': {
      const d      = (clientsData || []).map(normalizeClient);
      const totVal = d.reduce((s, c) => s + Number(c.contractValue || 0), 0);
      return {
        title: 'CLIENTS & CONTRACT PORTFOLIO REPORT',
        summaryRows: `<tr><td>Total Clients</td><td>${d.length}</td></tr><tr><td>Active</td><td>${d.filter(c => (c.status || '').toLowerCase() === 'active').length}</td></tr><tr><td>Total Amount (KES)</td><td>${totVal.toLocaleString()}</td></tr>`,
        tableHeaders: `<tr><th>Client ID</th><th>Site</th><th>Company Name</th><th>Contact Person</th><th>Phone</th><th>Total Amount (KES)</th><th>Location</th><th>Status</th></tr>`,
        tableRows: d.map((c) => `<tr><td>${c.clientId}</td><td>${c.siteId}</td><td>${c.companyName}</td><td>${c.contactPerson}</td><td>${c.phone}</td><td>${Number(c.contractValue || 0).toLocaleString()}</td><td>${c.location}</td><td>${(c.status || 'ACTIVE').toUpperCase()}</td></tr>`).join(''),
      };
    }
    case 'leaves': {
      const d        = applyLeavesFilters(leavesData, filters);
      const pending  = d.filter(l => (l.status || '').toLowerCase() === 'pending').length;
      const approved = d.filter(l => (l.status || '').toLowerCase() === 'approved').length;
      const rejected = d.filter(l => (l.status || '').toLowerCase() === 'rejected').length;
      return {
        title: 'STAFF LEAVE REQUESTS REPORT',
        summaryRows: `<tr><td>Total Records</td><td>${d.length}</td></tr><tr><td>Pending</td><td>${pending}</td></tr><tr><td>Approved</td><td>${approved}</td></tr><tr><td>Rejected</td><td>${rejected}</td></tr>`,
        tableHeaders: `<tr><th>ID</th><th>Staff ID</th><th>Staff Name</th><th>Leave Type</th><th>Start Date</th><th>End Date</th><th>Days</th><th>Status</th><th>Reason</th><th>Logged On</th></tr>`,
        tableRows: d.map((l) => {
          const s    = l.start_date ? new Date(l.start_date) : null;
          const e    = l.end_date   ? new Date(l.end_date)   : null;
          const days = s && e ? Math.max(1, Math.round((e - s) / 86400000) + 1) : '—';
          return `<tr><td>${l.id || '—'}</td><td>${l.staff_id || '—'}</td><td>${l.staff_name || '—'}</td><td>${l.leave_type || '—'}</td><td>${s ? s.toLocaleDateString('en-GB') : '—'}</td><td>${e ? e.toLocaleDateString('en-GB') : '—'}</td><td>${days}</td><td>${(l.status || 'PENDING').toUpperCase()}</td><td>${l.reason || '—'}</td><td>${l.created_at ? new Date(l.created_at).toLocaleDateString('en-GB') : '—'}</td></tr>`;
        }).join(''),
      };
    }
    case 'assignments': {
      const d          = applyAssignmentFilters(assignmentsData, filters);
      const active     = d.filter(a => (a.status || '').toLowerCase() === 'active').length;
      const completed  = d.filter(a => (a.status || '').toLowerCase() === 'completed').length;
      const terminated = d.filter(a => (a.status || '').toLowerCase() === 'terminated').length;
      return {
        title: 'STAFF ASSIGNMENTS & DEPLOYMENT REPORT',
        summaryRows: `<tr><td>Total Assignments</td><td>${d.length}</td></tr><tr><td>Active</td><td>${active}</td></tr><tr><td>Completed</td><td>${completed}</td></tr><tr><td>Terminated</td><td>${terminated}</td></tr>`,
        tableHeaders: `<tr><th>ID</th><th>Staff ID</th><th>Staff Name</th><th>Zone</th><th>County</th><th>Shift Type</th><th>Contract Start</th><th>Contract End</th><th>Assigned By</th><th>Status</th><th>Notes</th></tr>`,
        tableRows: d.map((a) => `<tr><td>${a.id || '—'}</td><td>${a.staff_id || '—'}</td><td>${a.staff_name || '—'}</td><td>${a.zone || '—'}</td><td>${a.county || '—'}</td><td>${a.shift_type || '—'}</td><td>${a.contract_start ? new Date(a.contract_start).toLocaleDateString('en-GB') : '—'}</td><td>${a.contract_end ? new Date(a.contract_end).toLocaleDateString('en-GB') : '—'}</td><td>${a.assigned_by || '—'}</td><td>${(a.status || 'ACTIVE').toUpperCase()}</td><td>${a.notes || '—'}</td></tr>`).join(''),
      };
    }
    case 'myGuards': {
      const d          = applyGuardsFilters(guardsData || [], filters);
      const active     = d.filter(g => g.status === 'Active').length;
      const inactive   = d.filter(g => g.status === 'Inactive').length;
      const dayShift   = d.filter(g => (g.shift || '').toLowerCase() === 'day').length;
      const nightShift = d.filter(g => (g.shift || '').toLowerCase() === 'night').length;
      return {
        title: 'SECURITY GUARDS REGISTER',
        summaryRows: `<tr><td>Total Guards</td><td>${d.length}</td></tr><tr><td>Active</td><td>${active}</td></tr><tr><td>Inactive</td><td>${inactive}</td></tr><tr><td>Day Shift</td><td>${dayShift}</td></tr><tr><td>Night Shift</td><td>${nightShift}</td></tr>`,
        tableHeaders: `<tr><th>#</th><th>Guard Name</th><th>Role</th><th>Staff ID</th><th>Phone</th><th>Shift</th><th>Zone</th><th>Status</th></tr>`,
        tableRows: d.map((g, i) => `<tr><td>${i + 1}</td><td>${g.full_name || '—'}</td><td style="text-transform:capitalize">${g.role || 'guard'}</td><td>${g.staff_id || '—'}</td><td>${g.phone || '—'}</td><td>${(g.shift || 'N/A').toUpperCase()}</td><td>${g.zone || '—'}</td><td>${g.status || '—'}</td></tr>`).join(''),
      };
    }
    default:
      return {
        title: 'EXECUTIVE SUMMARY STATUS INDEX',
        summaryRows: `<tr><td>Total Registered Active Staff</td><td>${summary?.totalStaff || 0}</td></tr><tr><td>Today's Attendance</td><td>${summary?.todayAttendance || 0}</td></tr><tr><td>Pending Advances</td><td>${summary?.pendingAdvances || 0}</td></tr><tr><td>Open Incidents</td><td>${summary?.openIncidents || 0}</td></tr>`,
        tableHeaders: `<tr><th>Metric</th><th>Value</th></tr>`,
        tableRows: `<tr><td>Total Registered Active Staff</td><td>${summary?.totalStaff || 0}</td></tr><tr><td>Today's Deployment Attendance</td><td>${summary?.todayAttendance || 0}</td></tr><tr><td>Awaiting Pending Advances</td><td>${summary?.pendingAdvances || 0}</td></tr><tr><td>Open Critical Unresolved Incidents</td><td>${summary?.openIncidents || 0}</td></tr>`,
      };
  }
};

// ─────────────────────────────────────────────
// HOOKS
// ─────────────────────────────────────────────
const useDebouncedValue = (value, delay = 500) => {
  const [dv, setDv] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDv(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return dv;
};

const useDebouncedFilter = (filters, delay = 300) => {
  const debouncedSearch = useDebouncedValue(filters.search, delay);
  return useMemo(() => ({ ...filters, search: debouncedSearch }), [filters, debouncedSearch]);
};

// All report queries now correctly prefixed with /reports/
const useReportQuery = (queryKey, endpoint, filters, enabled) =>
  useQuery({
    queryKey: [queryKey, filters],
    queryFn: async () => {
      const filterData = {
        ...filters,
        startDate: filters.startDate || DEFAULT_START_DATE,
        endDate:   filters.endDate   || today,
      };
      const params   = buildQueryParams(filterData);
      const response = await api.get(`${endpoint}?${params}`);
      return response.data?.data || response.data || [];
    },
    enabled,
  });

// ─────────────────────────────────────────────
// SHARED UI COMPONENTS
// ─────────────────────────────────────────────
const StatCard = ({ title, value, icon: Icon, color = 'green' }) => (
  <div className="p-5 bg-[#f6f8f7] border border-green-100 shadow-sm rounded-xl">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-bold tracking-wide text-green-700 uppercase">{title}</p>
        <p className="mt-2 text-3xl font-bold text-green-800">{value}</p>
      </div>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color === 'amber' ? 'bg-amber-50 text-amber-600' : color === 'red' ? 'bg-red-50 text-red-600' : 'bg-green-100 text-green-700'}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const normalized = (status || 'pending').toLowerCase();
  const colors = {
    approved: 'bg-green-100 text-green-700',    rejected: 'bg-red-100 text-red-700',
    pending:  'bg-amber-100 text-amber-700',    reviewed: 'bg-blue-100 text-blue-700',
    resolved: 'bg-green-100 text-green-700',    active:   'bg-green-100 text-green-700',
    inactive: 'bg-gray-100 text-gray-600',      present:  'bg-green-100 text-green-700',
    absent:   'bg-red-100 text-red-700',        late:     'bg-orange-100 text-orange-700',
    leave:    'bg-purple-100 text-purple-700',  completed:'bg-blue-100 text-blue-700',
    terminated:'bg-red-100 text-red-700',       scheduled:'bg-blue-100 text-blue-700',
    dayshift: 'bg-yellow-100 text-yellow-700',  nightshift:'bg-indigo-100 text-indigo-700',
    mpesa:    'bg-green-100 text-green-700',    bank:     'bg-blue-100 text-blue-700',
    annual:   'bg-cyan-100 text-cyan-700',      sick:     'bg-red-100 text-red-700',
    maternity:'bg-pink-100 text-pink-700',      paternity:'bg-blue-100 text-blue-700',
    unpaid:   'bg-gray-100 text-gray-600',      compassionate:'bg-purple-100 text-purple-700',
    day:      'bg-yellow-100 text-yellow-700',  night:    'bg-indigo-100 text-indigo-700',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${colors[normalized] || 'bg-gray-100 text-gray-700'}`}>
      {(status || 'Pending').toUpperCase()}
    </span>
  );
};

const FilterBar    = ({ children }) => <div className="flex flex-wrap gap-3 p-4 border-b border-green-100 bg-[#f6f8f7]">{children}</div>;
const DataTableCard = ({ title, children }) => (
  <div className="overflow-hidden bg-white border border-green-100 shadow-sm rounded-xl">
    <div className="px-5 py-3.5 font-semibold text-green-800 border-b bg-[#f6f8f7] text-sm">{title}</div>
    {children}
  </div>
);

const TableContent = ({ data, isLoading, isError, children }) => (
  <div className="overflow-x-auto">
    <table className="w-full table-auto">{children}</table>
    {isLoading  && <div className="p-10 text-sm text-center text-green-700 animate-pulse">Loading records...</div>}
    {!isLoading && isError  && <div className="p-10 text-sm text-center text-red-500">Failed to load data. Please try again or contact support.</div>}
    {!isLoading && !isError && (!data || data.length === 0) && <div className="p-10 text-sm text-center text-green-700">No records found for current filters.</div>}
  </div>
);

const DateRangeFilter = ({ filters, setFilters }) => {
  const [dateError, setDateError] = useState('');
  const handleStart = (e) => {
    let v = e.target.value;
    setDateError('');
    if (v < DEFAULT_START_DATE) { setDateError(`Start date cannot be before ${DEFAULT_START_DATE}`); v = DEFAULT_START_DATE; }
    setFilters((p) => ({ ...p, startDate: v }));
  };
  const handleEnd = (e) => {
    let v = e.target.value;
    setDateError('');
    if (v > today) { setDateError('End date cannot be in the future.'); v = today; }
    else if (filters.startDate && v < filters.startDate) { setDateError('End date cannot be before start date.'); v = filters.startDate; }
    setFilters((p) => ({ ...p, endDate: v }));
  };
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 bg-white px-3 py-1.5 border border-green-200 rounded-lg">
        <Calendar size={15} className="text-green-600" />
        <input type="date" value={filters.startDate} min={DEFAULT_START_DATE} max={today} onChange={handleStart} className="text-sm text-green-800 bg-transparent cursor-pointer focus:outline-none" />
        <span className="text-sm font-medium text-green-600">to</span>
        <input type="date" value={filters.endDate}   min={DEFAULT_START_DATE} max={today} onChange={handleEnd}  className="text-sm text-green-800 bg-transparent cursor-pointer focus:outline-none" />
      </div>
      {dateError && <p className="pl-1 text-xs text-red-500">{dateError}</p>}
    </div>
  );
};

const ResetButton = ({ onReset }) => (
  <button type="button" onClick={onReset} className="flex items-center gap-1 px-3 py-2 text-sm text-red-600 transition-colors border border-red-200 rounded-lg hover:bg-red-50">
    <RefreshCw size={14} /> Reset
  </button>
);

const TH = ({ children }) => <th className="px-3 py-2.5 text-xs font-bold tracking-wide text-left uppercase text-green-800 whitespace-nowrap">{children}</th>;
const TD = ({ children, className = '' }) => <td className={`px-3 py-2 text-sm text-green-800 align-top ${className}`}>{children}</td>;

const inputCls  = "flex-1 min-w-[180px] px-3 py-2 bg-white border border-green-200/80 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 placeholder-green-600/40 text-green-800";
const selectCls = "px-3 py-2 text-sm font-medium text-green-800 bg-white border border-green-200/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500";

// ─────────────────────────────────────────────
// TAB COMPONENTS
// ─────────────────────────────────────────────

const AdvancesTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyAdvanceFilters(data, filters), [data, filters.status, filters.search, filters.paymentMethod, filters.bankName]);
  const showBankFilter = filters.paymentMethod === 'bank' || filters.paymentMethod === '';
  return (
    <DataTableCard title="Staff Advances Directory">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select value={filters.paymentMethod} onChange={(e) => setFilters((p) => ({ ...p, paymentMethod: e.target.value, bankName: e.target.value !== 'bank' ? '' : p.bankName }))} className={selectCls}>
          <option value="">All Payment Methods</option>
          <option value="mpesa">M-Pesa</option>
          <option value="bank">Bank Transfer</option>
        </select>
        {showBankFilter && (
          <select value={filters.bankName} onChange={(e) => setFilters((p) => ({ ...p, bankName: e.target.value }))} className={selectCls} disabled={filters.paymentMethod === 'mpesa'}>
            <option value="">All Banks</option>
            {BANK_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        <input type="text" placeholder="Search staff ID, name, phone..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialAdvanceFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Staff ID</TH><TH>Amount</TH><TH>Payment Method</TH><TH>Phone / Account</TH><TH>Bank Name</TH><TH>Target Month</TH><TH>Status</TH><TH>Submitted By</TH><TH>Date Logged</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((adv, idx) => {
            const isBank = (adv.paymentMethod || '').toLowerCase() === 'bank';
            return (
              <tr key={adv.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
                <TD className="font-mono font-semibold">{adv.staff_id || adv.staffID || '—'}</TD>
                <TD className="font-bold">KES {Number(adv.amount || 0).toLocaleString()}</TD>
                <TD><StatusBadge status={adv.paymentMethod || 'mpesa'} /></TD>
                <TD className="font-mono text-xs">{isBank ? (adv.accountNumber || '—') : (adv.phone || '—')}</TD>
                <TD>{isBank ? (adv.bankName || '—') : <span className="text-xs text-gray-400">N/A</span>}</TD>
                <TD>{adv.advance_month && adv.advance_year ? `${adv.advance_month}/${adv.advance_year}` : '—'}</TD>
                <TD><StatusBadge status={adv.status} /></TD>
                <TD>{adv.submittedBy || 'N/A'}</TD>
                <TD className="text-xs">{adv.applicationDate || adv.submittedAt ? new Date(adv.applicationDate || adv.submittedAt).toLocaleDateString('en-GB') : '—'}</TD>
              </tr>
            );
          })}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const IncidentsTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyClientFilters(data, filters, [(i) => i.id, (i) => i.incident_type || i.type, (i) => i.description || i.title, (i) => i.location, (i) => i.reported_by]), [data, filters.status, filters.search]);
  return (
    <DataTableCard title="Security Incident Audit Deck">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input type="text" placeholder="Search incidents profile..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Incident ID</TH><TH>Classification</TH><TH>Description</TH><TH>Location</TH><TH>State</TH><TH>Reported On</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((inc, idx) => (
            <tr key={inc.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-mono font-semibold">{inc.id || '—'}</TD>
              <TD className="font-bold">{inc.incident_type || inc.type || '—'}</TD>
              <TD className="max-w-xs truncate" title={inc.description || inc.title}>{inc.description || inc.title || '—'}</TD>
              <TD>{inc.location || '—'}</TD>
              <TD><StatusBadge status={inc.status} /></TD>
              <TD className="text-xs">{inc.incident_date || inc.created_at ? new Date(inc.incident_date || inc.created_at).toLocaleString('en-GB') : '—'}</TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const PatrolsTab = ({ data, filters, setFilters, isLoading, isError }) => (
  <DataTableCard title="Patrol & OB Logs">
    <FilterBar>
      <DateRangeFilter filters={filters} setFilters={setFilters} />
      <input type="text" placeholder="Search description, nodes or personnel..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
    </FilterBar>
    <TableContent data={data} isLoading={isLoading} isError={isError}>
      <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Report ID</TH><TH>Assigned Staff</TH><TH>Node Location</TH><TH>Description</TH><TH>Timestamp</TH></tr></thead>
      <tbody className="bg-white divide-y divide-green-50">
        {(data || []).map((r, idx) => (
          <tr key={r.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
            <TD className="font-mono">{r.id || '—'}</TD>
            <TD className="font-semibold">{r.staffName || r.staff_id || '—'}</TD>
            <TD>{r.location || '—'}</TD>
            <TD className="max-w-xs truncate" title={r.description}>{r.description || '—'}</TD>
            <TD className="text-xs">{r.createdAt ? new Date(r.createdAt).toLocaleString('en-GB') : '—'}</TD>
          </tr>
        ))}
      </tbody>
    </TableContent>
  </DataTableCard>
);

const AttendanceTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyClientFilters(data, filters, [(i) => i.staff_id, (i) => i.notes]), [data, filters.status, filters.search]);
  return (
    <DataTableCard title="Personnel Attendance Deck">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Standings</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="late">Late</option>
          <option value="leave">Leave</option>
        </select>
        <input type="text" placeholder="Filter by Staff Tracking ID..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Staff ID</TH><TH>Date</TH><TH>Status</TH><TH>Check In</TH><TH>Check Out</TH><TH>Duration</TH><TH>Notes</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((record, idx) => {
            const checkIn  = record.check_in  || record.checkInTime  || null;
            const checkOut = record.check_out || record.checkOutTime || null;
            const computeDuration = (inT, outT) => {
              if (!inT || !outT) return '—';
              const toMins = (t) => { const p = t.toString().split(':'); return parseInt(p[0]) * 60 + parseInt(p[1]); };
              let diff = toMins(outT) - toMins(inT);
              if (diff < 0) diff += 1440;
              if (diff === 0) return '—';
              return `${Math.floor(diff / 60).toString().padStart(2, '0')}:${(diff % 60).toString().padStart(2, '0')}`;
            };
            const fmtTime = (t) => { if (!t) return '—'; const p = t.toString().split(':'); return p.length >= 2 ? `${p[0]}:${p[1]}` : t; };
            return (
              <tr key={`${record.staff_id}-${record.date}-${idx}`} className="hover:bg-[#f6f8f7] transition-colors">
                <TD className="font-mono font-semibold">{record.staff_id || '—'}</TD>
                <TD>{formatDateTime(record.date, 'date')}</TD>
                <TD><StatusBadge status={record.status} /></TD>
                <TD className="text-xs font-semibold">{fmtTime(checkIn)}</TD>
                <TD className="text-xs font-semibold">{fmtTime(checkOut)}</TD>
                <TD className="font-bold">{computeDuration(checkIn, checkOut)}</TD>
                <TD className="max-w-xs text-xs truncate" title={record.notes || ''}>{record.notes || '—'}</TD>
              </tr>
            );
          })}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const VisitorsTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyVisitorFilters(data, filters), [data, filters.status, filters.search, filters.hostOffice]);
  return (
    <DataTableCard title="Facility Access Log">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.hostOffice} onChange={(e) => setFilters((p) => ({ ...p, hostOffice: e.target.value }))} className={selectCls}>
          <option value="">All Host Offices</option>
          {HOST_OFFICE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <input type="text" placeholder="Search visitor, purpose or host..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialVisitorFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Visitor</TH><TH>Purpose</TH><TH>Host Office</TH><TH>Check In</TH><TH>Check Out</TH><TH>State</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((v, idx) => (
            <tr key={v.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-bold">{v.name || '—'}</TD>
              <TD>{v.purpose || '—'}</TD>
              <TD className="font-semibold">{v.host_office || v.visitedStaff || '—'}</TD>
              <TD className="text-xs">{formatDateTime(v.checkIn, 'datetime')}</TD>
              <TD className="text-xs">{formatDateTime(v.checkOut, 'datetime')}</TD>
              <TD><StatusBadge status={v.status} /></TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const GuardApplicationsTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const normalizedData = Array.isArray(data) ? data : (data?.data || []);
  const filteredData   = useMemo(() => applyClientFilters(normalizedData, filters, [(i) => i.fullName || `${i.first_name || ''} ${i.last_name || ''}`, (i) => i.applicantId || i.id, (i) => i.phone || i.phone_number]), [normalizedData, filters.status, filters.search]);
  return (
    <DataTableCard title="Guard Applications">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input type="text" placeholder="Search applicant name or ID..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Applicant ID</TH><TH>Full Name</TH><TH>Phone</TH><TH>Applied On</TH><TH>Status</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((app, idx) => (
            <tr key={app.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-mono font-semibold">{app.applicantId || app.id || '—'}</TD>
              <TD className="font-semibold">{app.fullName || `${app.first_name || ''} ${app.last_name || ''}`}</TD>
              <TD>{app.phone || app.phone_number || '—'}</TD>
              <TD className="text-xs">{app.created_at ? new Date(app.created_at).toLocaleDateString('en-GB') : '—'}</TD>
              <TD><StatusBadge status={app.status} /></TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const ShiftRosterTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyShiftRosterFilters(data, filters), [data, filters.status, filters.search, filters.shiftType]);
  const fmtTime = (t) => { if (!t) return '—'; const p = t.toString().split(':'); return p.length >= 2 ? `${p[0]}:${p[1]}` : t; };
  return (
    <DataTableCard title="Shift Roster Management">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.shiftType} onChange={(e) => setFilters((p) => ({ ...p, shiftType: e.target.value }))} className={selectCls}>
          <option value="">All Shift Types</option>
          <option value="dayshift">Day Shift</option>
          <option value="nightshift">Night Shift</option>
        </select>
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="pending">Pending</option>
          <option value="scheduled">Scheduled</option>
        </select>
        <input type="text" placeholder="Search shift ID, site, type or created by..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialShiftRosterFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Shift ID</TH><TH>Site ID</TH><TH>Shift Date</TH><TH>Start Time</TH><TH>End Time</TH><TH>Shift Type</TH><TH>Created By</TH><TH>Status</TH><TH>Guards</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((shift, idx) => (
            <tr key={shift.shift_id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-mono font-semibold">{shift.shift_id || '—'}</TD>
              <TD className="font-mono text-xs text-green-600">{shift.site_id || '—'}</TD>
              <TD>{shift.shift_date ? new Date(shift.shift_date).toLocaleDateString('en-GB') : '—'}</TD>
              <TD className="text-xs font-semibold">{fmtTime(shift.start_time)}</TD>
              <TD className="text-xs font-semibold">{fmtTime(shift.end_time)}</TD>
              <TD><StatusBadge status={shift.shift_type || 'scheduled'} /></TD>
              <TD>{shift.created_by || '—'}</TD>
              <TD><StatusBadge status={shift.status || 'active'} /></TD>
              <TD className="text-center">
                <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${Number(shift.assigned_count) > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'}`}>
                  {shift.assigned_count ?? 0}
                </span>
              </TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const ClientsTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const normalized   = useMemo(() => (data || []).map(normalizeClient), [data]);
  const filteredData = useMemo(() => {
    let result = [...normalized];
    if (filters.status) { const f = filters.status.toLowerCase().trim(); result = result.filter((c) => (c.status || '').toLowerCase().trim() === f); }
    if (filters.search?.trim()) {
      const term = filters.search.toLowerCase().trim();
      result = result.filter((c) =>
        c.companyName.toLowerCase().includes(term) || c.contactPerson.toLowerCase().includes(term) ||
        c.clientId.toString().toLowerCase().includes(term) || c.siteId.toString().toLowerCase().includes(term) ||
        c.phone.toLowerCase().includes(term) || c.location.toLowerCase().includes(term)
      );
    }
    return result;
  }, [normalized, filters.status, filters.search]);
  return (
    <DataTableCard title="Client Management">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Clients</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <input type="text" placeholder="Search client name or contract..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Client ID</TH><TH>Site</TH><TH>Company Name</TH><TH>Contact Person</TH><TH>Phone</TH><TH>Total Amount</TH><TH>Location</TH><TH>Status</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((client, idx) => (
            <tr key={`${client.clientId}-${idx}`} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-mono font-semibold">{client.clientId}</TD>
              <TD className="font-mono text-xs text-green-600">{client.siteId}</TD>
              <TD className="font-bold">{client.companyName}</TD>
              <TD>{client.contactPerson}</TD>
              <TD>{client.phone}</TD>
              <TD className="font-medium">KES {Number(client.contractValue || 0).toLocaleString()}</TD>
              <TD className="max-w-xs text-xs truncate" title={client.location}>{client.location}</TD>
              <TD><StatusBadge status={client.status} /></TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const AssignmentsTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyAssignmentFilters(data, filters), [data, filters.status, filters.search, filters.county, filters.shiftType]);
  return (
    <DataTableCard title="Staff Assignments & Deployment">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="terminated">Terminated</option>
        </select>
        <select value={filters.shiftType} onChange={(e) => setFilters((p) => ({ ...p, shiftType: e.target.value }))} className={selectCls}>
          <option value="">All Shift Types</option>
          <option value="day">Day</option>
          <option value="night">Night</option>
        </select>
        <select value={filters.county} onChange={(e) => setFilters((p) => ({ ...p, county: e.target.value }))} className={selectCls}>
          <option value="">All Counties</option>
          {KENYA_COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="text" placeholder="Search staff ID, name, zone or shift..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialAssignmentFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>ID</TH><TH>Staff ID</TH><TH>Staff Name</TH><TH>Zone</TH><TH>County</TH><TH>Shift Type</TH><TH>Contract Start</TH><TH>Contract End</TH><TH>Assigned By</TH><TH>Status</TH><TH>Notes</TH><TH>Assigned At</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((a, idx) => (
            <tr key={a.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-mono text-xs text-green-600">{a.id || '—'}</TD>
              <TD className="font-mono font-semibold">{a.staff_id || '—'}</TD>
              <TD className="font-semibold">{a.staff_name || '—'}</TD>
              <TD>{a.zone || '—'}</TD>
              <TD>{a.county || '—'}</TD>
              <TD className="font-medium">{a.shift_type || '—'}</TD>
              <TD className="text-xs">{a.contract_start ? new Date(a.contract_start).toLocaleDateString('en-GB') : '—'}</TD>
              <TD className="text-xs">{a.contract_end   ? new Date(a.contract_end).toLocaleDateString('en-GB')   : '—'}</TD>
              <TD>{a.assigned_by || '—'}</TD>
              <TD><StatusBadge status={a.status || 'active'} /></TD>
              <TD className="max-w-xs text-xs truncate" title={a.notes || ''}>{a.notes || '—'}</TD>
              <TD className="text-xs">{a.assigned_at || a.created_at ? new Date(a.assigned_at || a.created_at).toLocaleString('en-GB') : '—'}</TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const LeavesTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyLeavesFilters(data, filters), [data, filters.status, filters.search, filters.leaveType]);
  const leaveDays    = (start, end) => { if (!start || !end) return '—'; const s = new Date(start); const e = new Date(end); const d = Math.round((e - s) / 86400000) + 1; return d > 0 ? d : '—'; };
  return (
    <DataTableCard title="Staff Leave Requests">
      <FilterBar>
        <DateRangeFilter filters={filters} setFilters={setFilters} />
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select value={filters.leaveType} onChange={(e) => setFilters((p) => ({ ...p, leaveType: e.target.value }))} className={selectCls}>
          <option value="">All Leave Types</option>
          <option value="annual">Annual Leave</option>
          <option value="sick">Sick Leave</option>
          <option value="maternity">Maternity Leave</option>
          <option value="paternity">Paternity Leave</option>
          <option value="unpaid">Unpaid Leave</option>
          <option value="compassionate">Compassionate Leave</option>
        </select>
        <input type="text" placeholder="Search staff ID, name, leave type..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialLeavesFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>ID</TH><TH>Staff ID</TH><TH>Staff Name</TH><TH>Leave Type</TH><TH>Start Date</TH><TH>End Date</TH><TH>Days</TH><TH>Status</TH><TH>Reason</TH><TH>Logged On</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((l, idx) => (
            <tr key={l.id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-mono text-xs text-green-600">{l.id || '—'}</TD>
              <TD className="font-mono font-semibold">{l.staff_id || '—'}</TD>
              <TD className="font-semibold">{l.staff_name || '—'}</TD>
              <TD><StatusBadge status={l.leave_type || '—'} /></TD>
              <TD className="text-xs">{l.start_date ? new Date(l.start_date).toLocaleDateString('en-GB') : '—'}</TD>
              <TD className="text-xs">{l.end_date   ? new Date(l.end_date).toLocaleDateString('en-GB')   : '—'}</TD>
              <TD className="font-bold text-center">{leaveDays(l.start_date, l.end_date)}</TD>
              <TD><StatusBadge status={l.status || 'pending'} /></TD>
              <TD className="max-w-xs text-xs truncate" title={l.reason || ''}>{l.reason || '—'}</TD>
              <TD className="text-xs">{l.created_at ? new Date(l.created_at).toLocaleDateString('en-GB') : '—'}</TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

const MyGuardsTab = ({ data, filters, setFilters, isLoading, isError }) => {
  const filteredData = useMemo(() => applyGuardsFilters(data, filters), [data, filters.status, filters.search, filters.shiftType]);
  return (
    <DataTableCard title="Security Guards Register">
      <FilterBar>
        <select value={filters.shiftType || ''} onChange={(e) => setFilters((p) => ({ ...p, shiftType: e.target.value }))} className={selectCls}>
          <option value="">All Shifts</option>
          <option value="day">Day Shift</option>
          <option value="night">Night Shift</option>
        </select>
        <select value={filters.status || ''} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectCls}>
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
        <input type="text" placeholder="Search name, staff ID or phone..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} className={inputCls} />
        <ResetButton onReset={() => setFilters(createInitialGuardsFilterState())} />
      </FilterBar>
      <TableContent data={filteredData} isLoading={isLoading} isError={isError}>
        <thead><tr className="border-b border-green-100 bg-[#f6f8f7]"><TH>Guard Name</TH><TH>Role</TH><TH>Shift</TH><TH>Staff ID</TH><TH>Phone</TH><TH>Zone</TH><TH>Status</TH><TH>Actions</TH></tr></thead>
        <tbody className="bg-white divide-y divide-green-50">
          {filteredData.map((g, idx) => (
            <tr key={g.staff_id || idx} className="hover:bg-[#f6f8f7] transition-colors">
              <TD className="font-semibold">{g.full_name || '—'}</TD>
              <TD><span className="px-2.5 py-0.5 text-xs font-semibold rounded-md bg-emerald-100 text-emerald-700 capitalize">{g.role || 'guard'}</span></TD>
              <TD><StatusBadge status={(g.shift || 'N/A').toLowerCase()} /></TD>
              <TD className="font-mono text-xs">{g.staff_id || '—'}</TD>
              <TD className="font-mono text-xs">{g.phone || '—'}</TD>
              <TD>{g.zone || '—'}</TD>
              <TD><StatusBadge status={g.status || 'inactive'} /></TD>
              <TD>
                <button className="inline-flex items-center gap-1 text-xs font-medium text-green-700 transition-colors hover:text-green-900">
                  <Eye size={14} /> View
                </button>
              </TD>
            </tr>
          ))}
        </tbody>
      </TableContent>
    </DataTableCard>
  );
};

// ─────────────────────────────────────────────
// TAB CONFIG  — note: guardApplications id matches the useReportQuery key
// ─────────────────────────────────────────────
const TABS = [
  { id: 'overview',           label: 'Overview',           icon: BarChart3     },
  { id: 'advances',           label: 'Staff Advances',      icon: DollarSign    },
  { id: 'patrols',            label: 'Patrol & OB Reports', icon: FileText      },
  { id: 'incidents',          label: 'Incidents',           icon: AlertTriangle },
  { id: 'attendance',         label: 'Attendance',          icon: Clock         },
  { id: 'visitors',           label: 'Visitors',            icon: BadgeCheck    },
  { id: 'shiftRoster',        label: 'Shift Roster',        icon: Calendar      },
  { id: 'clients',            label: 'Clients',             icon: TrendingUp    },
  { id: 'assignments',        label: 'Assignments',         icon: Briefcase     },
  { id: 'leaves',             label: 'Leaves',              icon: PalmtreeIcon  },
  { id: 'guardApplications',  label: 'Guard Applications',  icon: Users         },
  { id: 'myGuards',           label: 'My Guards',           icon: Shield        },
];

// ─────────────────────────────────────────────
// ROOT COMPONENT
// ─────────────────────────────────────────────
const AdminReports = () => {
  const [activeTab, setActiveTab] = useState('overview');

  const [advanceFilters,     setAdvanceFilters]     = useState(createInitialAdvanceFilterState);
  const [incidentFilters,    setIncidentFilters]    = useState(createInitialFilterState);
  const [obFilters,          setObFilters]          = useState(createInitialFilterState);
  const [attendanceFilters,  setAttendanceFilters]  = useState(createInitialFilterState);
  const [visitorsFilters,    setVisitorsFilters]    = useState(createInitialVisitorFilterState);
  const [guardAppFilters,    setGuardAppFilters]    = useState(createInitialFilterState);
  const [shiftRosterFilters, setShiftRosterFilters] = useState(createInitialShiftRosterFilterState);
  const [clientsFilters,     setClientsFilters]     = useState(createInitialFilterState);
  const [assignmentFilters,  setAssignmentFilters]  = useState(createInitialAssignmentFilterState);
  const [leavesFilters,      setLeavesFilters]      = useState(createInitialLeavesFilterState);
  const [guardsFilters,      setGuardsFilters]      = useState(createInitialGuardsFilterState);

  const debouncedAdvanceFilters     = useDebouncedFilter(advanceFilters);
  const debouncedIncidentFilters    = useDebouncedFilter(incidentFilters);
  const debouncedObFilters          = useDebouncedFilter(obFilters);
  const debouncedAttendanceFilters  = useDebouncedFilter(attendanceFilters);
  const debouncedVisitorsFilters    = useDebouncedFilter(visitorsFilters);
  const debouncedGuardAppFilters    = useDebouncedFilter(guardAppFilters);
  const debouncedShiftRosterFilters = useDebouncedFilter(shiftRosterFilters);
  const debouncedClientsFilters     = useDebouncedFilter(clientsFilters);
  const debouncedAssignmentFilters  = useDebouncedFilter(assignmentFilters);
  const debouncedLeavesFilters      = useDebouncedFilter(leavesFilters);

  // Summary
  const { data: summary } = useQuery({
    queryKey: ['reports-summary'],
    queryFn: async () => { const r = await api.get('/reports/summary'); return r.data?.data || r.data; },
  });

  // ── All endpoints now correctly hit /reports/* ──────────────────────────
  const { data: advancesData = [],          isLoading: advancesLoading,    isError: advancesError    } = useReportQuery('advances',          '/reports/advances',          debouncedAdvanceFilters,     activeTab === 'advances');
  const { data: incidentsData = [],         isLoading: incidentsLoading,   isError: incidentsError   } = useReportQuery('incidents',         '/reports/incidents',         debouncedIncidentFilters,    activeTab === 'incidents');
  const { data: obData = [],                isLoading: obLoading,          isError: obError          } = useReportQuery('ob-reports',        '/reports/ob/reports',        debouncedObFilters,          activeTab === 'patrols');
  const { data: attendanceData = [],        isLoading: attendanceLoading,  isError: attendanceError  } = useReportQuery('attendance',        '/reports/attendance',        debouncedAttendanceFilters,  activeTab === 'attendance');
  const { data: visitorsData = [],          isLoading: visitorsLoading,    isError: visitorsError    } = useReportQuery('visitors',          '/reports/visitors',          debouncedVisitorsFilters,    activeTab === 'visitors');
  const { data: guardApplicationsData = [], isLoading: guardAppsLoading,   isError: guardAppsError   } = useReportQuery('guard-applications','/reports/applications',      debouncedGuardAppFilters,    activeTab === 'guardApplications');
  const { data: clientsData = [],           isLoading: clientsLoading,     isError: clientsError     } = useReportQuery('clients',           '/reports/clients',           debouncedClientsFilters,     activeTab === 'clients');
  const { data: assignmentsData = [],       isLoading: assignmentsLoading, isError: assignmentsError } = useReportQuery('assignments',       '/reports/assignments',       debouncedAssignmentFilters,  activeTab === 'assignments');
  const { data: leavesData = [],            isLoading: leavesLoading,      isError: leavesError      } = useReportQuery('leaves',            '/reports/leaves',            debouncedLeavesFilters,      activeTab === 'leaves');
  const { data: shiftRosterData = [],       isLoading: shiftRosterLoading, isError: shiftRosterError } = useReportQuery('shift-roster',      '/reports/shift-roster',      debouncedShiftRosterFilters, activeTab === 'shiftRoster');

  // Guards — now hits /reports/guards (backend returns shaped data directly)
  const { data: rawGuardsData = [], isLoading: guardsLoading, isError: guardsError } = useQuery({
    queryKey: ['guards', guardsFilters],
    queryFn: async () => {
      const params = buildQueryParams(guardsFilters);
      const res    = await api.get(`/reports/guards?${params}`);
      return Array.isArray(res.data?.data) ? res.data.data : (Array.isArray(res.data) ? res.data : []);
    },
    enabled:   activeTab === 'myGuards',
    retry:     1,
    staleTime: 2 * 60 * 1000,
  });

  const activePrintFilters = useMemo(() => {
    const map = {
      advances:           advanceFilters,
      incidents:          incidentFilters,
      patrols:            obFilters,
      attendance:         attendanceFilters,
      visitors:           visitorsFilters,
      guardApplications:  guardAppFilters,
      shiftRoster:        shiftRosterFilters,
      clients:            clientsFilters,
      assignments:        assignmentFilters,
      leaves:             leavesFilters,
      myGuards:           guardsFilters,
    };
    return map[activeTab] || createInitialFilterState();
  }, [activeTab, advanceFilters, incidentFilters, obFilters, attendanceFilters, visitorsFilters, guardAppFilters, shiftRosterFilters, clientsFilters, assignmentFilters, leavesFilters, guardsFilters]);

  const handlePrint = useCallback(() => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const { title, tableHeaders, tableRows, totalSection = '', summaryRows = '' } = buildPrintContent({
      activeTab, summary,
      advancesData, incidentsData, obData, attendanceData,
      visitorsData, guardApplicationsData, shiftRosterData, clientsData,
      assignmentsData, leavesData, guardsData: rawGuardsData,
      filters: activePrintFilters,
    });
    const html = buildPrintHTML({
      title, filterSummary: formatFilterSummary(activePrintFilters),
      tableHeaders, tableRows, totalSection, summaryRows,
      startDate: activePrintFilters.startDate, endDate: activePrintFilters.endDate,
    });
    printWindow.document.write(html);
    printWindow.document.close();
  }, [activeTab, summary, advancesData, incidentsData, obData, attendanceData, visitorsData, guardApplicationsData, shiftRosterData, clientsData, assignmentsData, leavesData, rawGuardsData, activePrintFilters]);

  return (
    <main className="space-y-6 bg-[#f6f8f7] min-h-screen p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-green-800">Admin Reports</h1>
          <p className="mt-1 text-sm text-green-700">Review filtered reports, export audit-ready summaries, and drill into active data.</p>
        </div>
        <button type="button" onClick={handlePrint} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-green-700 rounded-lg hover:bg-green-800 transition-colors shadow-sm">
          <Printer size={16} /> Print current tab
        </button>
      </div>

      <div className="border-b border-green-200/60">
        <div className="flex gap-1 pb-px overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm whitespace-nowrap border-b-2 transition-all ${activeTab === id ? 'border-green-700 text-green-900 bg-white' : 'border-transparent text-green-600 hover:text-green-800 hover:bg-white/60'}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Active Staff" value={summary?.totalStaff      || 0} icon={Users}         color="green" />
          <StatCard title="Pending Advances"   value={summary?.pendingAdvances || 0} icon={DollarSign}    color="amber" />
          <StatCard title="Open Incidents"     value={summary?.openIncidents   || 0} icon={AlertTriangle} color="red"   />
          <StatCard title="Visitors Today"     value={summary?.visitorsToday   || 0} icon={BadgeCheck}    color="green" />
        </div>
      )}

      {activeTab === 'advances'          && <AdvancesTab          data={advancesData}          filters={advanceFilters}     setFilters={setAdvanceFilters}     isLoading={advancesLoading}    isError={advancesError}    />}
      {activeTab === 'patrols'           && <PatrolsTab           data={obData}                filters={obFilters}          setFilters={setObFilters}          isLoading={obLoading}          isError={obError}          />}
      {activeTab === 'incidents'         && <IncidentsTab         data={incidentsData}         filters={incidentFilters}    setFilters={setIncidentFilters}    isLoading={incidentsLoading}   isError={incidentsError}   />}
      {activeTab === 'attendance'        && <AttendanceTab        data={attendanceData}        filters={attendanceFilters}  setFilters={setAttendanceFilters}  isLoading={attendanceLoading}  isError={attendanceError}  />}
      {activeTab === 'visitors'          && <VisitorsTab          data={visitorsData}          filters={visitorsFilters}    setFilters={setVisitorsFilters}    isLoading={visitorsLoading}    isError={visitorsError}    />}
      {activeTab === 'guardApplications' && <GuardApplicationsTab data={guardApplicationsData} filters={guardAppFilters}    setFilters={setGuardAppFilters}    isLoading={guardAppsLoading}   isError={guardAppsError}   />}
      {activeTab === 'shiftRoster'       && <ShiftRosterTab       data={shiftRosterData}       filters={shiftRosterFilters} setFilters={setShiftRosterFilters} isLoading={shiftRosterLoading} isError={shiftRosterError} />}
      {activeTab === 'clients'           && <ClientsTab           data={clientsData}           filters={clientsFilters}     setFilters={setClientsFilters}     isLoading={clientsLoading}     isError={clientsError}     />}
      {activeTab === 'assignments'       && <AssignmentsTab       data={assignmentsData}       filters={assignmentFilters}  setFilters={setAssignmentFilters}  isLoading={assignmentsLoading} isError={assignmentsError} />}
      {activeTab === 'leaves'            && <LeavesTab            data={leavesData}            filters={leavesFilters}      setFilters={setLeavesFilters}      isLoading={leavesLoading}      isError={leavesError}      />}
      {activeTab === 'myGuards'          && <MyGuardsTab          data={rawGuardsData}         filters={guardsFilters}      setFilters={setGuardsFilters}      isLoading={guardsLoading}      isError={guardsError}      />}
    </main>
  );
};

export default AdminReports;