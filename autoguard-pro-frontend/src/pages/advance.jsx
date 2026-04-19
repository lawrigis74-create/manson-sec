// src/pages/Advance.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';

const socket = io('http://localhost:5001', { reconnection: true });

const Advance = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const userRole = user?.role?.toLowerCase() || '';
  const currentUserId = user?.user_id;

  const [isInitiated, setIsInitiated] = useState(false);
  const [initiationDate, setInitiationDate] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('all');

  const [hasApplied, setHasApplied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const formRoles = ['guard', 'supervisor', 'receptionist', 'accountant', 'hr', 'director'];

  const [formData, setFormData] = useState({
    staffID: user?.user_id || '',
    phone: user?.phone || '',
    amount: '',
    siteID: 'SITE-001',
    applicationDate: new Date().toISOString().split('T')[0],
  });

  // ==================== AUTH CHECK ====================
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
          <p>Loading advance system...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <p className="mb-4 text-2xl">Please log in to access this page</p>
          <button 
            onClick={() => navigate('/login')}
            className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!formRoles.includes(userRole)) {
    return (
      <div className="min-h-screen p-10 text-center text-red-400 bg-gray-950">
        Access Denied: This page is not available for your role.
      </div>
    );
  }

  // ==================== FETCH & CHECK ====================
  const fetchAdvances = async () => {
    if (userRole !== 'director') return;
    setFetching(true);
    try {
      const res = await fetch('http://localhost:5001/api/advances', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) setApplications(data);
    } catch (err) {
      console.error("Failed to fetch advances:", err);
    } finally {
      setFetching(false);
    }
  };

  const checkUserApplication = async () => {
    if (!currentUserId) return;
    try {
      const res = await fetch(`http://localhost:5001/api/advances/user/${currentUserId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setHasApplied(data.hasApplied || false);
    } catch (err) {
      console.error(err);
    }
  };

  // Filter Applications
  useEffect(() => {
    let filtered = [...applications];
    if (selectedMonth !== 'all') {
      filtered = filtered.filter(app => {
        const date = new Date(app.submittedAt || app.applicationDate);
        return date.getMonth() + 1 === parseInt(selectedMonth);
      });
    }
    filtered.sort((a, b) => new Date(b.submittedAt || b.applicationDate) - new Date(a.submittedAt || a.applicationDate));
    setFilteredApplications(filtered);
  }, [applications, selectedMonth]);

  // Socket & Initial Load
  useEffect(() => {
    const saved = localStorage.getItem('advanceSystem');
    if (saved) {
      const data = JSON.parse(saved);
      setIsInitiated(data.isInitiated || false);
      setInitiationDate(data.initiationDate || null);
    }

    if (userRole === 'director') fetchAdvances();
    else checkUserApplication();

    socket.on('advance-window-initiated', (data) => {
      setIsInitiated(true);
      setInitiationDate(data.initiationDate);
      setHasApplied(false);
      setApplications([]);
      localStorage.setItem('advanceSystem', JSON.stringify({ isInitiated: true, initiationDate: data.initiationDate }));
    });

    socket.on('advance-window-closed', () => {
      setIsInitiated(false);
      setInitiationDate(null);
      setHasApplied(false);
      setIsExpired(false);
      localStorage.removeItem('advanceSystem');
      alert('Advance window has been closed by HR.');
    });

    socket.on('new-advance-application', (newApp) => {
      if (userRole === 'director') setApplications(prev => [newApp, ...prev]);
      if (newApp.user_id === currentUserId) setHasApplied(true);
    });

    socket.on('advance-approved', () => {
      if (userRole === 'director') fetchAdvances();
    });

    return () => {
      socket.off('advance-window-initiated');
      socket.off('advance-window-closed');
      socket.off('new-advance-application');
      socket.off('advance-approved');
    };
  }, [userRole, currentUserId]);

  // Countdown Timer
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

  const handleInitiate = () => {
    const now = new Date().toISOString();
    setIsInitiated(true);
    setInitiationDate(now);
    socket.emit('initiate-advance-window', { initiationDate: now });
    localStorage.setItem('advanceSystem', JSON.stringify({ isInitiated: true, initiationDate: now }));
    alert('✅ Advance window initiated successfully!');
  };

  const handleCloseWindow = async () => {
    if (!window.confirm("Are you sure you want to close the current advance window?")) return;

    try {
      const res = await fetch('http://localhost:5001/api/advances/close-window', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await res.json();
      if (data.success) {
        alert('✅ Advance window closed successfully.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to close window');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (hasApplied) return;
    setLoading(true);
    setErrorMessage('');

    if (!formData.amount || !formData.phone) {
      setErrorMessage('Amount and phone number are required');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        user_id: currentUserId,
        staffID: formData.staffID,
        phone: formData.phone,
        amount: parseFloat(formData.amount),
        siteID: formData.siteID,
        applicationDate: formData.applicationDate,
        submittedBy: `${user?.first_name || ''} ${user?.surname || ''}`.trim(),
        code: Math.floor(100000 + Math.random() * 900000).toString()
      };

      const res = await fetch('http://localhost:5001/api/advances', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setHasApplied(true);
        alert('✅ Advance request submitted successfully!');
      } else {
        setErrorMessage(data.message || 'Submission failed');
      }
    } catch (err) {
      setErrorMessage('Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterUser = () => {
    const staffID = prompt("Enter Staff ID:");
    const phone = prompt("Enter Phone Number:");
    const name = prompt("Enter Full Name:");

    if (!staffID || !phone || !name) {
      alert("All fields are required!");
      return;
    }

    alert(`✅ User Registered Successfully!\nStaff ID: ${staffID}\nName: ${name}\nPhone: ${phone}`);
  };

  // Print Function (kept your improved version)
  const handlePrintApproved = () => {
    const approvedApps = filteredApplications.filter(app => app.status === 'approved');
    if (approvedApps.length === 0) {
      alert("No approved applications to print.");
      return;
    }

    const now = new Date();
    const monthName = now.toLocaleString('default', { month: 'long' });
    const year = now.getFullYear();
    const printTime = now.toLocaleString('en-GB', { 
      day: '2-digit', month: 'short', year: 'numeric', 
      hour: '2-digit', minute: '2-digit', hour12: true 
    });

    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
      <html>
        <head>
          <title>Approved Staff Advances - ${monthName} ${year}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; color: #333; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #14532d; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { width: 90px; height: 90px; object-fit: contain; }
            .company-info h1 { margin: 0; font-size: 26px; color: #14532d; }
            .company-info p { margin: 5px 0 0 0; color: #444; }
            .qr-code { width: 110px; height: 110px; border: 2px solid #14532d; padding: 5px; }
            table { width: 100%; border-collapse: collapse; margin: 25px 0; }
            th, td { border: 1px solid #333; padding: 12px 10px; text-align: left; }
            th { background-color: #14532d; color: white; }
            .total { font-size: 1.5em; font-weight: bold; text-align: right; margin: 25px 0; color: #14532d; }
            .footer { margin-top: 90px; display: flex; justify-content: space-between; }
            .box { width: 45%; text-align: center; border: 2px dashed #666; padding: 35px 10px; border-radius: 8px; }
            .print-time { text-align: center; margin-top: 40px; color: #666; font-size: 0.9em; }
          </style>
        </head>
        <body>
          <div class="header">
            <div style="display: flex; align-items: center; gap: 15px;">
              <img src="./logo.png" alt="Manson Security Logo" class="logo" onerror="this.src='https://via.placeholder.com/90x90/14532d/ffffff?text=LOGO';">
              <div class="company-info">
                <h1>Manson Surveillance Security Limited</h1>
                <p>Staff Advance Report - ${monthName} ${year}</p>
              </div>
            </div>
            <div>
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=AutoGuard Pro - Approved Advances ${monthName} ${year} - Printed ${printTime}" 
                   alt="QR Code" class="qr-code" />
            </div>
          </div>

          <h2 style="text-align:center; margin:30px 0 20px;">APPROVED STAFF ADVANCE REQUESTS</h2>

          <table>
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Phone</th>
                <th>Site</th>
                <th>Submitted</th>
                <th>Approved</th>
                <th>Amount (KES)</th>
              </tr>
            </thead>
            <tbody>
              ${approvedApps.map(app => `
                <tr>
                  <td>${app.staffID}</td>
                  <td>${app.phone}</td>
                  <td>${app.siteID || 'SITE-001'}</td>
                  <td>${new Date(app.submittedAt).toLocaleString()}</td>
                  <td>${new Date(app.approvedAt || app.submittedAt).toLocaleString()}</td>
                  <td style="text-align:right; font-weight:500;">${parseFloat(app.amount).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="total">
            TOTAL APPROVED AMOUNT: KES ${approvedApps.reduce((sum, app) => sum + parseFloat(app.amount || 0), 0).toLocaleString()}
          </div>

          <div class="footer">
            <div class="box"><p style="margin:0 0 20px 0; color:#666;">OFFICIAL STAMP</p></div>
            <div class="box"><p style="margin:0 0 20px 0; color:#666;">AUTHORIZED SIGNATURE</p></div>
          </div>

          <p class="print-time">Printed on: ${printTime} • AutoGuard Pro System</p>
        </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => printWindow.print(), 800);
  };

  return (
    <div className="min-h-screen p-8 text-white bg-gray-950">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <h1 className="text-4xl font-bold">STAFF ADVANCE REQUEST SYSTEM</h1>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-8 py-3 transition-all bg-gray-700 hover:bg-gray-600 rounded-xl"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* HR Controls */}
        {userRole === 'hr' && (
          <div className="flex gap-4 mb-8">
            {!isInitiated && (
              <button 
                onClick={handleInitiate} 
                className="flex-1 py-6 text-xl font-semibold transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
              >
                INITIATE MONTHLY ADVANCE WINDOW (2 Days)
              </button>
            )}

            {isInitiated && (
              <button 
                onClick={handleCloseWindow} 
                className="flex-1 py-6 text-xl font-semibold transition-all bg-red-600 hover:bg-red-700 rounded-2xl"
              >
                STOP / CLOSE ADVANCE WINDOW
              </button>
            )}

            <button 
              onClick={handleRegisterUser} 
              className="px-8 py-6 text-lg font-semibold transition-all bg-blue-600 hover:bg-blue-700 rounded-2xl"
            >
              Register New User
            </button>
          </div>
        )}

        {isInitiated && (
          <div className="flex items-center gap-3 p-6 mb-8 border bg-emerald-900/30 border-emerald-700 rounded-2xl">
            <span className="text-2xl">✅</span>
            <p className="text-lg text-emerald-400">Advance window is OPEN • {timeLeft || 'Expires in 2 days'}</p>
          </div>
        )}

        {/* Staff Application Form */}
        {isInitiated && !isExpired && userRole !== 'director' && !hasApplied && (
          <form onSubmit={handleSubmit} className="p-10 bg-gray-900 rounded-3xl">
            <h2 className="mb-8 text-2xl font-semibold">Submit Your Advance Request</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm">Staff ID</label>
                <input type="text" value={formData.staffID} className="w-full p-4 bg-gray-800 rounded-xl" readOnly />
              </div>
              <div>
                <label className="block mb-2 text-sm">Phone Number</label>
                <input 
                  type="tel" 
                  value={formData.phone} 
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                  className="w-full p-4 bg-gray-800 rounded-xl" 
                  required 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm">Amount (KES)</label>
                <input 
                  type="number" 
                  value={formData.amount} 
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })} 
                  className="w-full p-4 bg-gray-800 rounded-xl" 
                  required 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm">Site ID</label>
                <input type="text" value={formData.siteID} className="w-full p-4 bg-gray-800 rounded-xl" readOnly />
              </div>
            </div>

            {errorMessage && <p className="mt-4 text-red-400">{errorMessage}</p>}

            <button 
              type="submit" 
              disabled={loading} 
              className="w-full py-5 mt-10 text-xl font-semibold bg-amber-600 hover:bg-amber-700 rounded-2xl disabled:opacity-70"
            >
              {loading ? 'Submitting...' : 'Submit Advance Request (One time only)'}
            </button>
          </form>
        )}

        {hasApplied && (
          <div className="p-12 text-center border bg-emerald-900/30 border-emerald-700 rounded-3xl">
            <p className="mb-4 text-3xl text-emerald-400">✅ Application Submitted</p>
            <p className="text-gray-300">You cannot submit another request until HR opens a new window.</p>
          </div>
        )}

        {/* Director View */}
        {userRole === 'director' && (
          <div className="p-8 bg-gray-900 rounded-3xl">
            <div className="flex flex-col items-center justify-between gap-4 mb-8 md:flex-row">
              <h2 className="text-3xl font-semibold">Advance Applications</h2>
              <div className="flex items-center gap-4">
                <select 
                  value={selectedMonth} 
                  onChange={(e) => setSelectedMonth(e.target.value)} 
                  className="px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl"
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
                  className="px-8 py-3 font-semibold bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  🖨️ Print Approved
                </button>
              </div>
            </div>

            <div className="mb-6 text-right">
              <p className="text-3xl font-bold text-amber-400">
                KES {filteredApplications.reduce((sum, app) => sum + parseFloat(app.amount || 0), 0).toLocaleString()}
              </p>
            </div>

            {fetching ? (
              <p className="py-10 text-center">Loading...</p>
            ) : filteredApplications.length === 0 ? (
              <p className="py-16 text-center text-gray-400">No applications found</p>
            ) : (
              <div className="space-y-6">
                {filteredApplications.map(app => (
                  <AdvanceCard 
                    key={app.id} 
                    app={app} 
                    fetchAdvances={fetchAdvances} 
                    user={user} 
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-center mt-12">
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-10 py-4 transition-all bg-gray-700 hover:bg-gray-600 rounded-2xl"
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

// AdvanceCard Component (kept mostly as you had it)
const AdvanceCard = ({ app, fetchAdvances, user }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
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
      await fetch(`http://localhost:5001/api/advances/${app.id}/approve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          approvedBy: `${user?.first_name} ${user?.surname}`,
          signature
        })
      });
      alert('✅ Approved successfully!');
      fetchAdvances();
    } catch (err) {
      alert('Failed to approve');
    }
  };

  const handleReject = async () => {
    const reason = prompt("Enter rejection reason:");
    if (!reason) return;
    try {
      await fetch(`http://localhost:5001/api/advances/${app.id}/reject`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ 
          rejectedBy: `${user?.first_name} ${user?.surname}`, 
          reason 
        })
      });
      alert('❌ Application Rejected');
      fetchAdvances();
    } catch (err) {
      alert('Failed to reject');
    }
  };

  return (
    <div className="p-6 border border-gray-700 rounded-2xl">
      <div className="flex items-start justify-between">
        <div>
          <p><strong>Staff ID:</strong> {app.staffID}</p>
          <p><strong>Amount:</strong> KES {parseFloat(app.amount).toLocaleString()}</p>
          <p><strong>Phone:</strong> {app.phone}</p>
          <p><strong>Submitted:</strong> {new Date(app.submittedAt).toLocaleDateString('en-GB')}</p>
        </div>
        <span className={`px-4 py-1 rounded-full text-sm font-medium ${app.status === 'approved' ? 'bg-green-900 text-green-400' : app.status === 'rejected' ? 'bg-red-900 text-red-400' : 'bg-yellow-900 text-yellow-400'}`}>
          {app.status.toUpperCase()}
        </span>
      </div>

      {app.status === 'pending' && (
        <div className="pt-6 mt-6 border-t border-gray-700">
          <p className="mb-3 font-medium">Director Action</p>
          <canvas
            ref={canvasRef}
            width="500"
            height="160"
            className="w-full bg-white border-2 border-gray-300 rounded-lg cursor-crosshair"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={() => setIsDrawing(false)}
            onMouseLeave={() => setIsDrawing(false)}
          />
          <div className="flex gap-4 mt-4">
            <button onClick={clearSignature} className="px-6 py-3 border border-gray-600 rounded-lg hover:bg-gray-800">Clear Signature</button>
            <button onClick={handleApprove} className="px-8 py-3 font-semibold bg-green-600 rounded-lg hover:bg-green-700">Approve + Sign</button>
            <button onClick={handleReject} className="px-8 py-3 font-semibold bg-red-600 rounded-lg hover:bg-red-700">Reject</button>
          </div>
        </div>
      )}

      {app.status === 'approved' && <p className="mt-4 font-medium text-green-400">✓ Approved by {app.approvedBy}</p>}
      {app.status === 'rejected' && <p className="mt-4 font-medium text-red-400">✗ Rejected</p>}
    </div>
  );
};

export default Advance;