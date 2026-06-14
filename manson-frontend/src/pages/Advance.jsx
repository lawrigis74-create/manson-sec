// src/pages/Advance.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import io from 'socket.io-client';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

const socket = io('http://localhost:5001', {
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

// Bank options with digit requirements
const BANK_OPTIONS = [
  { label: 'Equity Bank', digits: 13 },
  { label: 'KCB (Kenya Commercial Bank)', minDigits: 10, maxDigits: 12 },
  { label: 'Absa Bank', digits: 10 },
  { label: 'Standard Chartered Bank', digits: 10 },
  { label: 'NCBA', minDigits: 10, maxDigits: 14 },
];

const getBankHint = (bank) => {
  if (!bank) return '';
  const b = BANK_OPTIONS.find((b) => b.label === bank);
  if (!b) return '';
  if (b.digits) return `${b.digits} digits`;
  return `${b.minDigits}–${b.maxDigits} digits`;
};

const validateAccountNumber = (bank, value) => {
  const b = BANK_OPTIONS.find((b) => b.label === bank);
  if (!b) return false;
  const len = value.length;
  if (b.digits) return len === b.digits;
  return len >= b.minDigits && len <= b.maxDigits;
};

const Advance = () => {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const userRole = user?.role?.toLowerCase() || '';
  const currentUserId = user?.staff_id;

  // Window State
  const [isInitiated, setIsInitiated] = useState(false);
  const [initiationDate, setInitiationDate] = useState(null);
  const [initiatedMonth, setInitiatedMonth] = useState(null);
  const [initiatedYear, setInitiatedYear] = useState(null);
  const [initiatedBy, setInitiatedBy] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  // Data
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [hasApplied, setHasApplied] = useState(false);

  // UI States
  const [loading, setLoading] = useState(false);
  const [initiateLoading, setInitiateLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Status toast notification
  const [statusNotification, setStatusNotification] = useState(null);

  // HR Initiation
  const [initMonth, setInitMonth] = useState(new Date().getMonth() + 1);
  const [initYear, setInitYear] = useState(new Date().getFullYear());

  const formRoles = ['guard', 'supervisor', 'receptionist', 'accountant', 'hr', 'director'];

  const [formData, setFormData] = useState({
    staffID: user?.staff_id || '',
    paymentMethod: '',
    phone: '',
    bankName: '',
    accountNumber: '',
    amount: '',
    siteID: 'SITE-001',
  });

  // Auth Guard
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
          <p className="text-green-800">Loading advance system...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="text-center">
          <p className="mb-6 text-2xl text-green-800">Please log in to access this page</p>
          <button onClick={() => navigate('/login')} className="px-8 py-3 text-white transition bg-green-700 hover:bg-green-800 rounded-2xl">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!formRoles.includes(userRole)) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center text-2xl font-semibold text-red-600">
        Access Denied
      </div>
    );
  }

  // Filtered Applications
  useEffect(() => {
    let filtered = [...applications];
    if (selectedMonth !== 'all') {
      filtered = filtered.filter((app) => {
        const date = new Date(app.submittedAt || app.applicationDate);
        return date.getMonth() + 1 === parseInt(selectedMonth);
      });
    }
    filtered.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    setFilteredApplications(filtered);
  }, [applications, selectedMonth]);

  const totalAmount = filteredApplications.reduce((sum, app) => sum + parseFloat(app.amount || 0), 0);

  // Socket & Initial Load
  useEffect(() => {
    const saved = localStorage.getItem('advanceSystem');
    if (saved) {
      const data = JSON.parse(saved);
      setIsInitiated(true);
      setInitiationDate(data.initiationDate);
      setInitiatedMonth(data.month);
      setInitiatedYear(data.year);
      setInitiatedBy(data.initiatedBy);
    }

    if (userRole === 'director') fetchAdvances();
    else checkUserApplication();

    const handleWindowInitiated = (data) => {
      setIsInitiated(true);
      setInitiationDate(data.initiationDate);
      setInitiatedMonth(data.month);
      setInitiatedYear(data.year);
      setInitiatedBy(data.initiatedBy);
      setHasApplied(false);
      localStorage.setItem('advanceSystem', JSON.stringify(data));
    };

    const handleWindowClosed = () => resetWindowState();

    const handleNewApplication = (newApp) => {
      if (userRole === 'director') setApplications((prev) => [newApp, ...prev]);
      if (newApp.staff_id === currentUserId) setHasApplied(true);
    };

    const handleApproved = (data) => {
      if (userRole === 'director') fetchAdvances();
      if (data?.staff_id === currentUserId) {
        showStatusNotification('approved', '✅ Your advance request has been approved! A confirmation email has been sent to you.');
      }
    };

    const handleRejected = (data) => {
      if (data?.staff_id === currentUserId) {
        showStatusNotification('rejected', `❌ Your advance request was rejected. A notification email has been sent to you.`);
      }
    };

    socket.on('advance-window-initiated', handleWindowInitiated);
    socket.on('advance-window-closed', handleWindowClosed);
    socket.on('new-advance-application', handleNewApplication);
    socket.on('advance-approved', handleApproved);
    socket.on('advance-rejected', handleRejected);

    return () => socket.off();
  }, [userRole, currentUserId]);

  const showStatusNotification = (type, message) => {
    setStatusNotification({ type, message });
    setTimeout(() => setStatusNotification(null), 8000);
  };

  const resetWindowState = () => {
    setIsInitiated(false);
    setInitiationDate(null);
    setInitiatedMonth(null);
    setInitiatedYear(null);
    setInitiatedBy(null);
    setHasApplied(false);
    setIsExpired(false);
    setTimeLeft('');
    localStorage.removeItem('advanceSystem');
  };

  // Timer
  useEffect(() => {
    if (!isInitiated || !initiationDate) return;
    const interval = setInterval(() => {
      const now = new Date();
      const end = new Date(initiationDate);
      end.setDate(end.getDate() + 2);
      const diff = end - now;
      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft('Expired');
        return clearInterval(interval);
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setTimeLeft(`${hours}h ${minutes}m left`);
    }, 60000);
    return () => clearInterval(interval);
  }, [isInitiated, initiationDate]);

  const fetchAdvances = async () => {
    setFetching(true);
    try {
      const res = await api.get('/advances');
      setApplications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  const checkUserApplication = async () => {
    if (!currentUserId) return;
    try {
      const res = await api.get(`/advances/user/${currentUserId}`);
      setHasApplied(res.data?.hasApplied || false);
    } catch (err) {
      console.error(err);
    }
  };

  // ==================== VALIDATION ====================
  const validateForm = () => {
    const amount = parseFloat(formData.amount);
    if (!formData.paymentMethod) return 'Please select a payment method.';
    if (formData.paymentMethod === 'mpesa') {
      const phone = formData.phone.trim();
      if (!/^\+254\d{9}$/.test(phone)) return 'M-Pesa number must be in format +254XXXXXXXXX (12 digits total).';
    }
    if (formData.paymentMethod === 'bank') {
      if (!formData.bankName) return 'Please select a bank.';
      if (!formData.accountNumber.trim()) return 'Please enter your account number.';
      if (!/^\d+$/.test(formData.accountNumber)) return 'Account number must contain digits only.';
      if (!validateAccountNumber(formData.bankName, formData.accountNumber)) {
        return `Account number for ${formData.bankName} must be ${getBankHint(formData.bankName)}.`;
      }
    }
    if (!formData.amount) return 'Please enter an amount.';
    if (isNaN(amount) || amount < 500) return 'Minimum advance amount is KES 500.';
    if (amount > 2500) return 'Maximum advance amount is KES 2,500.';
    return null;
  };

  // ==================== HANDLERS ====================
  const handleInitiate = async () => {
    setInitiateLoading(true);
    setErrorMessage('');
    try {
      const res = await api.post('/advances/initiate-window', {
        month: initMonth,
        year: initYear,
        initiatedBy: `${user?.first_name || ''} ${user?.surname || ''}`.trim() || 'HR',
      });
      if (res.data.success) {
        // Socket will handle state update
      }
    } catch (err) {
      console.error(err);
      setErrorMessage(err.response?.data?.message || 'Failed to initiate advance window');
    } finally {
      setInitiateLoading(false);
    }
  };

  const handleCloseWindow = async () => {
    if (!window.confirm('Close the current advance window?')) return;
    try {
      const res = await api.post('/advances/close-window');
      if (res.data.success) resetWindowState();
    } catch (err) {
      alert('Failed to close window');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (hasApplied) return;

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const payload = {
        staff_id: currentUserId,
        staffID: formData.staffID,
        paymentMethod: formData.paymentMethod,
        phone: formData.paymentMethod === 'mpesa' ? formData.phone.trim() : undefined,
        bankName: formData.paymentMethod === 'bank' ? formData.bankName : undefined,
        accountNumber: formData.paymentMethod === 'bank' ? formData.accountNumber.trim() : undefined,
        amount: parseFloat(formData.amount),
        siteID: formData.siteID,
        submittedBy: `${user?.first_name || ''} ${user?.surname || ''}`.trim(),
        advance_month: initiatedMonth,
        advance_year: initiatedYear,
      };

      const res = await api.post('/advances', payload);
      if (res.data.success) {
        setHasApplied(true);
        setErrorMessage('');
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterUser = () => {
    const staffID = prompt('Enter Staff ID:');
    const phone = prompt('Enter Phone Number:');
    const name = prompt('Enter Full Name:');
    if (!staffID || !phone || !name) return alert('All fields are required!');
    alert(`✅ User Registered:\nStaff ID: ${staffID}\nName: ${name}\nPhone: ${phone}`);
  };

  // ==================== PRINT ====================
  const handlePrintApproved = () => {
    const approvedApps = applications.filter((app) => app.status === 'approved');
    if (approvedApps.length === 0) {
      alert('No approved applications to print.');
      return;
    }

    const printContent = `
      <html>
        <head>
          <title>Approved Staff Advances - Manson Security</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 30px; color: #1f2937; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 4px solid #166534; padding-bottom: 15px; margin-bottom: 20px; }
            .logo { height: 80px; }
            .title { font-size: 28px; font-weight: bold; color: #166534; text-align: center; margin: 10px 0; }
            table { width: 100%; border-collapse: collapse; margin: 25px 0; }
            th, td { border: 1px solid #166534; padding: 12px; text-align: left; }
            th { background-color: #f0fdf4; color: #166534; }
            .total { font-size: 22px; font-weight: bold; text-align: right; color: #166534; margin: 20px 0; }
            .footer { margin-top: 60px; display: flex; justify-content: space-between; }
            .stamp-box { width: 220px; height: 140px; border: 2px dashed #166534; text-align: center; padding-top: 40px; font-weight: bold; }
            .watermark {
              position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-35deg);
              font-size: 80px; color: rgba(22, 101, 52, 0.08); font-weight: bold; pointer-events: none;
              white-space: nowrap; z-index: -1;
            }
            .page-number { text-align: center; margin-top: 30px; color: #666; }
          </style>
        </head>
        <body>
          <div class="watermark">MANSON SECURITY</div>
          <div class="header">
            <img src="/logo.png" alt="Manson Security Logo" class="logo" onerror="this.style.display='none';">
            <div style="text-align:center;">
              <h1 class="title">STAFF ADVANCE REQUEST SYSTEM</h1>
              <p style="margin:0; color:#166534;">Approved Advances Report</p>
            </div>
            <div style="text-align:right; font-size:14px;">Date: ${new Date().toLocaleDateString('en-GB')}</div>
          </div>
          <div class="total">TOTAL APPROVED: KES ${approvedApps.reduce((sum, app) => sum + parseFloat(app.amount || 0), 0).toLocaleString()}</div>
          <table>
            <thead>
              <tr>
                <th>Staff ID</th><th>Name</th><th>Amount (KES)</th>
                <th>Payment</th><th>Submitted</th><th>Approved By</th>
              </tr>
            </thead>
            <tbody>
              ${approvedApps
                .map(
                  (app) => `
                <tr>
                  <td>${app.staffID}</td>
                  <td>${app.submittedBy || 'N/A'}</td>
                  <td>${parseFloat(app.amount).toLocaleString()}</td>
                  <td>${app.paymentMethod === 'mpesa' ? `M-Pesa: ${app.phone}` : `${app.bankName}: ${app.accountNumber}`}</td>
                  <td>${new Date(app.submittedAt).toLocaleDateString('en-GB')}</td>
                  <td>${app.approvedBy || 'Director'}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
          <div class="footer">
            <div class="stamp-box">OFFICIAL STAMP</div>
            <div class="stamp-box">AUTHORIZED SIGNATURE</div>
          </div>
          <div class="page-number">MSSL 01 / ${approvedApps.length} | Generated on ${new Date().toLocaleString()}</div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 600);
  };

  // ==================== RENDER ====================
  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">

      {/* Status Toast Notification */}
      {statusNotification && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-start gap-4 px-6 py-5 rounded-2xl shadow-2xl text-white text-base font-semibold max-w-sm transition-all
            ${statusNotification.type === 'approved' ? 'bg-green-700' : 'bg-red-600'}`}
        >
          <span className="text-2xl leading-none">
            {statusNotification.type === 'approved' ? '✅' : '❌'}
          </span>
          <span className="flex-1">{statusNotification.message}</span>
          <button
            onClick={() => setStatusNotification(null)}
            className="ml-2 text-xl leading-none opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="max-w-5xl px-6 pt-10 mx-auto">
        <div className="flex items-center justify-between mb-10">
          <h1 className="text-4xl font-bold tracking-tight text-green-800">STAFF ADVANCE REQUEST SYSTEM</h1>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-8 py-3 font-medium text-white transition bg-green-700 hover:bg-green-800 rounded-2xl"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* HR Controls */}
        {userRole === 'hr' && (
          <div className="p-8 mb-10 bg-white border border-gray-200 shadow rounded-3xl">
            {!isInitiated ? (
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold text-green-800">Initiate Advance Window</h3>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  <div>
                    <label className="block mb-2 font-medium text-green-800">Month</label>
                    <select
                      value={initMonth}
                      onChange={(e) => setInitMonth(parseInt(e.target.value))}
                      className="w-full p-4 text-green-800 border border-gray-300 bg-gray-50 rounded-2xl focus:border-green-600 focus:ring-green-500"
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {new Date(0, i).toLocaleString('default', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block mb-2 font-medium text-green-800">Year</label>
                    <select
                      value={initYear}
                      onChange={(e) => setInitYear(parseInt(e.target.value))}
                      className="w-full p-4 text-green-800 border border-gray-300 bg-gray-50 rounded-2xl focus:border-green-600"
                    >
                      {[new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1].map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={handleInitiate}
                      disabled={initiateLoading}
                      className="w-full py-6 text-xl font-semibold text-white transition bg-green-600 hover:bg-green-700 rounded-2xl disabled:opacity-70"
                    >
                      {initiateLoading ? 'Initiating...' : 'INITIATE ADVANCE WINDOW'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={handleCloseWindow}
                className="w-full py-6 text-xl font-semibold text-white transition bg-red-600 hover:bg-red-700 rounded-2xl"
              >
                STOP / CLOSE ADVANCE WINDOW
              </button>
            )}
            <button
              onClick={handleRegisterUser}
              className="w-full py-4 mt-6 text-lg font-semibold text-white transition bg-blue-600 hover:bg-blue-700 rounded-2xl"
            >
              Register New User
            </button>
          </div>
        )}

        {/* Window Status Banner */}
        {isInitiated && (
          <div className="flex items-center gap-4 p-6 mb-8 border bg-emerald-900/10 border-emerald-700 rounded-3xl">
            <span className="text-3xl">✅</span>
            <div>
              <p className="text-lg font-semibold text-green-800">
                Advance window is <strong>OPEN</strong> for{' '}
                <strong>
                  {new Date(initiatedYear, initiatedMonth - 1).toLocaleString('default', { month: 'long' })} {initiatedYear}
                </strong>
              </p>
              <p className="mt-1 text-emerald-700">{timeLeft || 'Expires in 2 days'}</p>
            </div>
          </div>
        )}

        {/* Staff Application Form */}
        {isInitiated && !isExpired && userRole !== 'director' && !hasApplied && (
          <form onSubmit={handleSubmit} className="p-10 text-white bg-green-700 rounded-3xl">
            <h2 className="mb-2 text-3xl font-semibold">Submit Your Advance Request</h2>
            <p className="mb-8 text-sm text-green-200">One application per window • Min KES 500 • Max KES 2,500</p>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Staff ID */}
              <div>
                <label className="block mb-2 text-sm opacity-90">Staff ID</label>
                <input
                  type="text"
                  value={formData.staffID}
                  className="w-full p-4 bg-green-800 cursor-not-allowed rounded-2xl opacity-70"
                  readOnly
                />
              </div>

              {/* Site ID */}
              <div>
                <label className="block mb-2 text-sm opacity-90">Site ID</label>
                <input
                  type="text"
                  value={formData.siteID}
                  className="w-full p-4 bg-green-800 cursor-not-allowed rounded-2xl opacity-70"
                  readOnly
                />
              </div>

              {/* Payment Method — full width */}
              <div className="md:col-span-2">
                <label className="block mb-2 text-sm opacity-90">Mode of Payment</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paymentMethod: e.target.value,
                      phone: '',
                      bankName: '',
                      accountNumber: '',
                    })
                  }
                  className="w-full p-4 text-white bg-green-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-300"
                  required
                >
                  <option value="" disabled>-- Select payment method --</option>
                  <option value="mpesa">M-Pesa</option>
                  <option value="bank">Bank Transfer</option>
                </select>
              </div>

              {/* M-Pesa Phone Number */}
              {formData.paymentMethod === 'mpesa' && (
                <div className="md:col-span-2">
                  <label className="block mb-2 text-sm opacity-90">
                    M-Pesa Phone Number
                    <span className="ml-2 text-xs text-green-300">(Format: +254XXXXXXXXX — 12 digits)</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      let val = e.target.value;
                      if (val && !val.startsWith('+')) val = '+254' + val.replace(/\D/g, '');
                      val = val.replace(/[^\d+]/g, '');
                      if (val.length > 13) val = val.slice(0, 13);
                      setFormData({ ...formData, phone: val });
                    }}
                    placeholder="+254729327728"
                    className="w-full p-4 placeholder-green-500 bg-green-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-300"
                    maxLength={13}
                    required
                  />
                  {formData.phone && !/^\+254\d{9}$/.test(formData.phone) && (
                    <p className="mt-1 text-xs text-red-300">Must be exactly +254 followed by 9 digits (12 digits total)</p>
                  )}
                </div>
              )}

              {/* Bank Transfer Fields */}
              {formData.paymentMethod === 'bank' && (
                <>
                  <div className="md:col-span-2">
                    <label className="block mb-2 text-sm opacity-90">Select Bank</label>
                    <select
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value, accountNumber: '' })}
                      className="w-full p-4 text-white bg-green-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-300"
                      required
                    >
                      <option value="" disabled>-- Select your bank --</option>
                      {BANK_OPTIONS.map((b) => (
                        <option key={b.label} value={b.label}>
                          {b.label} ({b.digits ? `${b.digits} digits` : `${b.minDigits}–${b.maxDigits} digits`})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block mb-2 text-sm opacity-90">
                      Account Number
                      {formData.bankName && (
                        <span className="ml-2 text-xs text-green-300">({getBankHint(formData.bankName)} required)</span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={formData.accountNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        const bank = BANK_OPTIONS.find((b) => b.label === formData.bankName);
                        const maxLen = bank ? (bank.digits ?? bank.maxDigits) : 20;
                        setFormData({ ...formData, accountNumber: val.slice(0, maxLen) });
                      }}
                      placeholder={formData.bankName ? `Enter ${getBankHint(formData.bankName)} account number` : 'Select a bank first'}
                      className="w-full p-4 placeholder-green-500 bg-green-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-300"
                      disabled={!formData.bankName}
                      required
                    />
                    {formData.bankName && formData.accountNumber && !validateAccountNumber(formData.bankName, formData.accountNumber) && (
                      <p className="mt-1 text-xs text-red-300">
                        {formData.bankName} requires {getBankHint(formData.bankName)}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* Amount */}
              <div className="md:col-span-2">
                <label className="block mb-2 text-sm opacity-90">
                  Amount (KES)
                  <span className="ml-2 text-xs text-green-300">Min: 500 — Max: 2,500</span>
                </label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  min={500}
                  max={2500}
                  placeholder="500 – 2,500"
                  className="w-full p-4 placeholder-green-500 bg-green-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-300"
                  required
                />
                {formData.amount && (parseFloat(formData.amount) < 500 || parseFloat(formData.amount) > 2500) && (
                  <p className="mt-1 text-xs text-red-300">Amount must be between KES 500 and KES 2,500</p>
                )}
              </div>
            </div>

            {errorMessage && (
              <div className="p-4 mt-6 border border-red-400 bg-red-900/40 rounded-2xl">
                <p className="font-medium text-red-300">{errorMessage}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 mt-10 text-xl font-semibold text-green-800 transition bg-green-100 hover:bg-white rounded-2xl disabled:opacity-70"
            >
              {loading ? 'Submitting...' : 'Submit Advance Request (One time only)'}
            </button>
          </form>
        )}

        {/* Already Applied */}
        {hasApplied && (
          <div className="p-12 text-center border bg-emerald-900/10 border-emerald-700 rounded-3xl">
            <p className="mb-4 text-4xl">✅</p>
            <p className="mb-2 text-2xl font-semibold text-green-800">Application Submitted</p>
            <p className="text-green-700">You have already submitted a request for this window. You cannot submit another until HR opens a new window.</p>
          </div>
        )}

        {/* Closed notice for non-HR, non-director staff */}
        {!isInitiated && userRole !== 'director' && userRole !== 'hr' && (
          <div className="p-12 text-center bg-white border border-gray-200 shadow rounded-3xl">
            <p className="mb-4 text-4xl">🔒</p>
            <p className="mb-2 text-2xl font-semibold text-green-800">No Active Advance Window</p>
            <p className="text-green-700">The advance application window is currently closed. Please check back when HR initiates a new window.</p>
          </div>
        )}

        {/* Director View */}
        {userRole === 'director' && (
          <div className="p-8 bg-white shadow rounded-3xl">
            <div className="flex flex-col justify-between gap-4 mb-8 md:flex-row md:items-center">
              <h2 className="text-3xl font-semibold text-green-800">Advance Applications</h2>
              <div className="flex items-center gap-4">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-5 py-3 text-green-800 bg-gray-100 border border-gray-300 rounded-2xl focus:border-green-600"
                >
                  <option value="all">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(0, i).toLocaleString('default', { month: 'long' })}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handlePrintApproved}
                  className="flex items-center gap-2 px-8 py-3 font-semibold text-white transition bg-green-700 hover:bg-green-800 rounded-2xl"
                >
                  🖨️ Print Approved
                </button>
              </div>
            </div>

            <div className="mb-8 text-right">
              <p className="text-sm text-gray-600">TOTAL REQUESTED</p>
              <p className="text-4xl font-bold text-green-700">KES {totalAmount.toLocaleString()}</p>
            </div>

            {fetching ? (
              <p className="py-20 text-center text-green-800">Loading applications...</p>
            ) : filteredApplications.length === 0 ? (
              <p className="py-20 text-center text-gray-500">No applications found</p>
            ) : (
              <div className="space-y-6">
                {filteredApplications.map((app) => (
                  <AdvanceCard key={app.id || app.staff_id} app={app} fetchAdvances={fetchAdvances} user={user} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== AdvanceCard Component ====================
const AdvanceCard = ({ app, fetchAdvances, user }) => {
  const canvasRef = React.useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#166534';
    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.lineTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
    ctx.stroke();
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleApprove = async () => {
    const signature = canvasRef.current.toDataURL('image/png');
    try {
      await api.put(`/advances/${app.staff_id}/approve`, {
        approvedBy: `${user?.first_name} ${user?.surname}`,
        signature,
      });
      alert('✅ Approved successfully! A notification email has been sent to the applicant.');
      fetchAdvances();
    } catch (err) {
      console.error(err);
      alert('Failed to approve');
    }
  };

  const handleReject = async () => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    try {
      await api.put(`/advances/${app.staff_id}/reject`, {
        rejectedBy: `${user?.first_name} ${user?.surname}`,
        reason,
      });
      alert('❌ Application Rejected. A notification email has been sent to the applicant.');
      fetchAdvances();
    } catch (err) {
      console.error(err);
      alert('Failed to reject');
    }
  };

  return (
    <div className="p-6 bg-[#f6f8f7] border border-gray-200 shadow-sm rounded-3xl">
      <div className="flex items-start justify-between">
        <div className="space-y-1 text-green-800">
          <p><strong>Staff ID:</strong> {app.staffID}</p>
          <p><strong>Amount:</strong> KES {parseFloat(app.amount).toLocaleString()}</p>
          <p>
            <strong>Payment:</strong>{' '}
            {app.paymentMethod === 'mpesa'
              ? `M-Pesa — ${app.phone}`
              : app.paymentMethod === 'bank'
              ? `${app.bankName} — Acc: ${app.accountNumber}`
              : app.phone
              ? `M-Pesa — ${app.phone}`
              : 'N/A'}
          </p>
          <p><strong>Submitted:</strong> {new Date(app.submittedAt).toLocaleDateString('en-GB')}</p>
        </div>
        <span
          className={`px-5 py-2 rounded-full text-sm font-semibold ${
            app.status === 'approved'
              ? 'bg-green-100 text-green-700'
              : app.status === 'rejected'
              ? 'bg-red-100 text-red-700'
              : 'bg-amber-100 text-amber-700'
          }`}
        >
          {app.status?.toUpperCase() || 'PENDING'}
        </span>
      </div>

      {app.status === 'pending' && (
        <div className="pt-6 mt-6 border-t border-gray-200">
          <p className="mb-4 font-medium text-green-800">Director Signature</p>
          <canvas
            ref={canvasRef}
            width="500"
            height="160"
            className="w-full bg-white border-2 border-gray-300 rounded-2xl cursor-crosshair"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={() => setIsDrawing(false)}
            onMouseLeave={() => setIsDrawing(false)}
          />
          <div className="flex gap-4 mt-4">
            <button onClick={clearSignature} className="px-6 py-3 text-green-800 border border-gray-300 rounded-2xl hover:bg-gray-100">
              Clear Signature
            </button>
            <button onClick={handleApprove} className="px-8 py-3 font-semibold text-white bg-green-700 hover:bg-green-800 rounded-2xl">
              Approve + Sign
            </button>
            <button onClick={handleReject} className="px-8 py-3 font-semibold text-white bg-red-600 hover:bg-red-700 rounded-2xl">
              Reject
            </button>
          </div>
        </div>
      )}

      {app.status === 'approved' && (
        <p className="mt-4 font-medium text-green-700">✓ Approved by {app.approvedBy}</p>
      )}
      {app.status === 'rejected' && <p className="mt-4 font-medium text-red-700">✗ Rejected</p>}
    </div>
  );
};

export default Advance;
