// src/pages/AssignPage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
  timeout: 12000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

const AssignPage = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Data States
  const [staff, setStaff] = useState([]);
  const [sites, setSites] = useState([]);
  const [currentAssignments, setCurrentAssignments] = useState([]);

  // UI States
  const [loading, setLoading] = useState(true);
  const [assignLoading, setAssignLoading] = useState(false);
  const [unassignLoading, setUnassignLoading] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilterStart, setDateFilterStart] = useState('');
  const [dateFilterEnd, setDateFilterEnd] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  // Bulk Selection
  const [selectedStaff, setSelectedStaff] = useState(new Set());

  // Form State
  const [formData, setFormData] = useState({
    siteID: '',
    shift: 'Day',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    notes: ''
  });

  // Fetch All Data
  const fetchAllData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    
    setLoading(true);
    setError('');

    try {
      await Promise.all([
        fetchStaff(),
        fetchSites(),
        fetchCurrentAssignments()
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const fetchStaff = async () => {
    try {
      const res = await api.get('/users');
      const data = Array.isArray(res.data) ? res.data : (res.data?.users || res.data?.data || []);
      setStaff(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load staff records.');
    }
  };

  const fetchSites = async () => {
    try {
      const res = await api.get('/sites');
      const data = Array.isArray(res.data) ? res.data : (res.data?.sites || res.data?.data || []);
      setSites(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load deployment sites.');
    }
  };

  const fetchCurrentAssignments = async () => {
    try {
      const res = await api.get('/assignments');
      const data = Array.isArray(res.data) ? res.data : [];
      setCurrentAssignments(data);
    } catch (err) {
      console.error('Failed to fetch assignments:', err);
      setCurrentAssignments([]);
    }
  };

  const getAssignment = useCallback((staffId) => {
    return currentAssignments.find(a => String(a.staff_id) === String(staffId));
  }, [currentAssignments]);

  const isAssigned = useCallback((staffId) => !!getAssignment(staffId), [getAssignment]);

  const filteredStaff = useMemo(() => {
    return staff.filter(person => {
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        const matchesSearch = 
          person?.first_name?.toLowerCase().includes(term) ||
          person?.surname?.toLowerCase().includes(term) ||
          person?.staff_id?.toString().toLowerCase().includes(term);
        if (!matchesSearch) return false;
      }

      const assignment = getAssignment(person.staff_id);

      if (statusFilter === 'assigned' && !assignment) return false;
      if (statusFilter === 'unassigned' && assignment) return false;

      if (assignment) {
        if (dateFilterStart && assignment.contract_start) {
          if (new Date(assignment.contract_start) < new Date(dateFilterStart)) return false;
        }
        if (dateFilterEnd && assignment.contract_start) {
          if (new Date(assignment.contract_start) > new Date(dateFilterEnd)) return false;
        }
      } else if (dateFilterStart || dateFilterEnd) {
        return false;
      }

      return true;
    });
  }, [staff, searchTerm, statusFilter, dateFilterStart, dateFilterEnd, getAssignment]);

  const toggleSelect = (staffId) => {
    if (isAssigned(staffId)) return;
    const newSet = new Set(selectedStaff);
    newSet.has(staffId) ? newSet.delete(staffId) : newSet.add(staffId);
    setSelectedStaff(newSet);
  };

  const toggleSelectAll = () => {
    const available = filteredStaff.filter(s => !isAssigned(s.staff_id));
    if (selectedStaff.size === available.length) {
      setSelectedStaff(new Set());
    } else {
      setSelectedStaff(new Set(available.map(s => s.staff_id)));
    }
  };

  const openAssignmentModal = (person) => {
    const assignment = getAssignment(person.staff_id);
    if (assignment) {
      setSelectedAssignment({ ...assignment, staff: person });
      setShowModal(true);
    }
  };

  const handleAssign = async (staffMembers) => {
    if (!formData.siteID) {
      setError("Please select a site location before assigning.");
      return;
    }

    const members = Array.isArray(staffMembers) ? staffMembers : [staffMembers];
    if (!window.confirm(`Assign ${members.length} staff member(s)?`)) return;

    setAssignLoading(true);
    setError('');

    try {
      const payloadBase = {
        siteID: formData.siteID,
        shift: formData.shift,
        startDate: formData.startDate,
        endDate: formData.endDate || null,
        assignedBy: `${user?.first_name} ${user?.surname || ''}`,
        notes: formData.notes?.trim()
      };

      for (const member of members) {
        await api.post('/assignments', { ...payloadBase, staff_id: member.staff_id });
      }

      setSuccess(`✅ ${members.length} staff member(s) successfully assigned!`);
      setSelectedStaff(new Set());
      await fetchCurrentAssignments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete assignment.');
    } finally {
      setAssignLoading(false);
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  const handleUnassign = async (assignmentId, staffName) => {
    if (!window.confirm(`Unassign ${staffName}?`)) return;

    setUnassignLoading(assignmentId);
    setError('');

    try {
      await api.delete(`/assignments/${assignmentId}`);
      setSuccess(`✅ ${staffName} has been unassigned.`);
      await fetchCurrentAssignments();
      if (showModal) setShowModal(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to unassign staff.');
    } finally {
      setUnassignLoading(null);
      setTimeout(() => setSuccess(''), 4000);
    }
  };

  // ==================== CUSTOM PRINT FUNCTION ====================
  const handlePrint = () => {
    const printContent = `
      <html>
        <head>

          <style>
            body { 
              font-family: 'Segoe UI', Arial, sans-serif; 
              margin: 40px; 
              color: #166534; 
              background: #f6f8f7; 
              line-height: 1.6;
            }
            .header { 

              display: flex; 
              justify-content: space-between; 
              align-items: center; 
              border-bottom: 5px solid #166534; 
              padding-bottom: 20px; 
              margin-bottom: 30px;
            }
            .title { 
              font-size: 32px; 
              font-weight: bold; 
              color: #166534; 
              text-align: center;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 25px 0; 
            }
            th, td { 
              border: 1px solid #86efac; 
              padding: 12px 10px; 
              text-align: left;
            }
            th { 
              background-color: #f0fdf4; 
              color: #166534; 
              font-weight: 600;
            }
            tr:nth-child(even) { background-color: #f8fafc; }
            .status-assigned { color: #d97706; font-weight: 600; }
            .status-available { color: #166534; font-weight: 600; }
            .watermark {
              position: fixed; 
              top: 50%; 
              left: 50%; 
              transform: translate(-50%, -50%) rotate(-35deg);
              font-size: 90px; 
              color: rgba(22, 101, 52, 0.08); 
              font-weight: bold; 
              pointer-events: none;
              white-space: nowrap;
              z-index: -1;
            }
            .footer {
              margin-top: 60px;
              text-align: center;
              font-size: 13px;
              color: #4b5563;
            }
          </style>
        </head>
        <body>
          <div class="watermark"></div>
          

                      <div class="header">
            <img src="/logo.png" alt="Manson Security Logo" class="logo" onerror="this.style.display='none';this.nextElementSibling.style.display='block';">
            <div style="text-align:center;">
              <h1 class="title">PERSONNEL DEPLOYMENT ROSTER</h1>
              <p style="text-align:center; margin:8px 0 0 0; color:#4b5563;">
            </div>
            <div style="text-align:right; font-size:14px;">
              Date: ${new Date().toLocaleDateString('en-GB')}
            </div>
          </div>
            <div style="text-align:right; font-size:14px;">
              <strong>Filter:</strong> ${statusFilter.toUpperCase()}<br>
              ${searchTerm ? `Search: "${searchTerm}"<br>` : ''}
              ${dateFilterStart ? `From: ${dateFilterStart}` : ''}
              ${dateFilterEnd ? ` To: ${dateFilterEnd}` : ''}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Full Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Site / Zone</th>
                <th>Shift</th>
                <th>Start Date</th>
              </tr>
            </thead>
            <tbody>
              ${filteredStaff.map(person => {
                const assignment = getAssignment(person.staff_id);
                return `
                  <tr>
                    <td><strong>${person.staff_id}</strong></td>
                    <td>${person.first_name} ${person.surname}</td>
                    <td>${person.role || 'Staff'}</td>
                    <td class="${assignment ? 'status-assigned' : 'status-available'}">
                      ${assignment ? '● ASSIGNED' : '✓ AVAILABLE'}
                    </td>
                    <td>${assignment ? assignment.zone || 'N/A' : '-'}</td>
                    <td>${assignment ? assignment.shift_type || '-' : '-'}</td>
                    <td>${assignment && assignment.contract_start ? assignment.contract_start : '-'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div class="footer">
            AutoGuard Pro • Total Records: ${filteredStaff.length} • Printed by ${user?.first_name} ${user?.surname || ''}
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.open();
    printWindow.document.write(printContent);
    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.print();
    };
  };

  if (authLoading) return <LoadingScreen message="Verifying session..." />;
  if (!isAuthenticated || !user) return <AccessDenied navigate={navigate} />;

  const canAssign = !!formData.siteID && !assignLoading;

  return (
    <div className="min-h-screen bg-[#f6f8f7] pb-12 text-green-800">
      <div className="max-w-6xl px-6 pt-10 mx-auto">
        
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 mb-10 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-green-900">ASSIGN STAFF</h1>
            <p className="mt-1 text-green-700">Manage personnel deployment across operational sites</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-5 py-3 font-semibold text-white transition bg-blue-700 hover:bg-blue-800 rounded-2xl"
            >
              🖨️ Print Report
            </button>
            <button 
              onClick={fetchAllData} 
              className="flex items-center gap-2 px-5 py-3 font-medium transition bg-white border border-gray-300 hover:bg-gray-50 rounded-2xl"
            >
              ↻ Refresh
            </button>
            <button 
              onClick={() => navigate('/dashboard')} 
              className="flex items-center gap-2 px-6 py-3 font-medium text-white transition bg-green-700 hover:bg-green-800 rounded-2xl"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="p-6 mb-8 bg-white border border-gray-100 shadow-sm rounded-3xl">
          <h3 className="mb-4 text-sm font-bold tracking-wide text-green-900 uppercase">1. Deployment Settings</h3>
          {/* ... (Form fields remain the same) ... */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-5">
            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Site Location</label>
              <select value={formData.siteID} onChange={(e) => setFormData({ ...formData, siteID: e.target.value })}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white">
                <option value="">-- Select Site --</option>
                {sites.map((site, i) => (
                  <option key={site.site_id || site.id || i} value={site.site_id || site.id}>
                    {site.site_name ? `${site.site_id} - ${site.site_name}` : site.site_id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Shift</label>
              <select value={formData.shift} onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white">
                <option value="Day">Day Shift</option>
                <option value="Night">Night Shift</option>
                <option value="Split">Split Shift</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Start Date</label>
              <input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white" />
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">End Date (Optional)</label>
              <input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white" />
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Assignment Notes</label>
              <input type="text" placeholder="Duty notes..." value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white" />
            </div>
          </div>

          <hr className="my-6 border-gray-100" />

          <h3 className="mb-4 text-sm font-bold tracking-wide text-green-900 uppercase">2. Advanced Filters</h3>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Search Text</label>
              <input type="text" placeholder="Name or Staff ID..." value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white" />
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Deployment Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white">
                <option value="all">All Personnel</option>
                <option value="assigned">Assigned Only</option>
                <option value="unassigned">Available / Not Assigned</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Filter Start Date</label>
              <input type="date" value={dateFilterStart} onChange={(e) => setDateFilterStart(e.target.value)}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white" />
            </div>

            <div>
              <label className="block mb-2 text-sm font-semibold text-green-900">Filter End Date</label>
              <input type="date" value={dateFilterEnd} onChange={(e) => setDateFilterEnd(e.target.value)}
                className="w-full px-5 py-4 text-sm transition border border-gray-200 bg-gray-50 rounded-2xl focus:border-green-600 focus:bg-white" />
            </div>
          </div>
        </div>

        {error && <div className="p-4 mb-6 text-red-700 border border-red-200 bg-red-50 rounded-2xl">{error}</div>}
        {success && <div className="p-4 mb-6 font-medium text-green-800 border border-green-200 bg-green-50 rounded-2xl">{success}</div>}

        {/* Bulk Action Bar */}
        {selectedStaff.size > 0 && (
          <div className="flex flex-col justify-between p-5 mb-6 border border-green-200 sm:flex-row sm:items-center bg-green-50 rounded-3xl">
            <span className="text-lg font-semibold text-green-800">
              {selectedStaff.size} staff member{selectedStaff.size > 1 ? 's' : ''} selected
            </span>
            <button
              onClick={() => handleAssign(staff.filter(s => selectedStaff.has(s.staff_id)))}
              disabled={!canAssign}
              className="mt-3 sm:mt-0 px-10 py-3.5 font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50 rounded-2xl transition"
            >
              {assignLoading ? 'Assigning...' : `Assign ${selectedStaff.size} to Site`}
            </button>
          </div>
        )}

        {/* Roster */}
        <div className="overflow-hidden bg-white border border-gray-100 shadow-sm rounded-3xl">
          <div className="flex items-center justify-between px-6 py-5 border-b bg-gray-50">
            <h2 className="text-xl font-bold text-green-900">
              Personnel Roster ({filteredStaff.length})
            </h2>
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <input type="checkbox" checked={selectedStaff.size > 0 && selectedStaff.size === filteredStaff.filter(s => !isAssigned(s.staff_id)).length}
                onChange={toggleSelectAll} className="w-5 h-5 cursor-pointer accent-green-700" />
              Select All Available
            </label>
          </div>

          {loading ? (
            <LoadingScreen message="Loading personnel directory..." />
          ) : filteredStaff.length === 0 ? (
            <div className="py-20 text-center text-gray-400">No records found matching your criteria.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredStaff.map((person) => {
                const assignment = getAssignment(person.staff_id);
                const alreadyAssigned = !!assignment;

                return (
                  <div key={person.staff_id} className={`p-6 flex flex-col sm:flex-row sm:items-center gap-6 transition-all ${alreadyAssigned ? 'bg-gray-50' : 'hover:bg-gray-50'}`}
                    onClick={() => alreadyAssigned && openAssignmentModal(person)}>
                    {/* Rest of your card UI remains unchanged */}
                    <div className="flex items-center flex-1 gap-4">
                      <input type="checkbox" checked={selectedStaff.has(person.staff_id)} onChange={(e) => { e.stopPropagation(); toggleSelect(person.staff_id); }}
                        disabled={alreadyAssigned} className="w-5 h-5 cursor-pointer accent-green-700" />

                      <div className="flex items-center justify-center flex-shrink-0 text-3xl border border-green-100 w-14 h-14 bg-green-50 rounded-2xl">
                        👤
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-lg font-bold text-gray-900 truncate">
                          {person.first_name} {person.surname}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                        <span className="font-mono font-medium bg-gray-100 px-2 py-0.5 rounded text-gray-700">{person.staff_id}</span>
                        <span className="capitalize px-3 py-0.5 bg-gray-100 rounded-full text-xs font-medium">
                          {person.role || 'Staff'}
                        </span>
                      </div>
                    </div>

                    <div>
                      {alreadyAssigned ? (
                        <span className="px-3 py-1 text-xs font-semibold border rounded-full text-amber-700 border-amber-200 bg-amber-50">● Assigned</span>
                      ) : (
                        <span className="px-3 py-1 text-xs font-semibold text-green-700 border border-green-200 rounded-full bg-green-50">✓ Available</span>
                      )}
                    </div>

                    <div className="flex-1 sm:text-right">
                      {alreadyAssigned ? (
                        <div className="text-right">
                          <div className="text-sm font-bold text-gray-800">
                            {assignment.zone} • {assignment.shift_type} Shift
                          </div>
                          {assignment.contract_start && <div className="text-xs text-gray-500 mt-0.5">Start: {assignment.contract_start}</div>}
                          <button onClick={(e) => { e.stopPropagation(); handleUnassign(assignment.id, `${person.first_name} ${person.surname}`); }}
                            disabled={unassignLoading === assignment.id}
                            className="px-6 py-2 mt-2 text-sm font-medium text-white transition bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-50">
                            {unassignLoading === assignment.id ? 'Unassigning...' : 'Unassign'}
                          </button>
                        </div>
                      ) : (
                        <button onClick={(e) => { e.stopPropagation(); handleAssign(person); }} disabled={!canAssign}
                          className="px-9 py-3.5 bg-green-700 hover:bg-green-800 disabled:bg-gray-300 text-white font-semibold rounded-2xl transition whitespace-nowrap">
                          Assign to Site
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal remains the same */}
      {showModal && selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          {/* ... Modal content unchanged ... */}
        </div>
      )}
    </div>
  );
};

const LoadingScreen = ({ message }) => (
  <div className="py-20 text-center">
    <div className="w-10 h-10 mx-auto mb-4 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
    <p className="font-medium text-green-700">{message}</p>
  </div>
);

const AccessDenied = ({ navigate }) => (
  <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
    <div className="max-w-sm px-6 text-center">
      <h2 className="mb-4 text-3xl font-bold text-green-900">Access Denied</h2>
      <button onClick={() => navigate('/staff-login')} className="w-full py-4 font-semibold text-white transition bg-green-700 hover:bg-green-800 rounded-2xl">
        Go to Login
      </button>
    </div>
  </div>
);

export default AssignPage;