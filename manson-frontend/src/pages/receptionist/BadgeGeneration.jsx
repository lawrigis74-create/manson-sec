// src/pages/BadgeGeneration.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { QrCode, ArrowLeft, Printer, AlertTriangle, Bell } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import io from 'socket.io-client';

const socket = io('http://localhost:5001', {
  reconnection: true,
  reconnectionAttempts: 5,
});

const BadgeGeneration = () => {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const allowedRoles = ['receptionist', 'admin', 'supervisor', 'director'];

  // Office mapping for notifications
  const officeNotificationMap = {
    'Director Office': 'director',
    'Accounts Office': 'accountant',
    'HR Office': 'hr',
    'General Manager Office': 'director', // or 'supervisor' if you have GM role
  };

  // ==================== AUTH GUARD ====================
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-green-600 border-t-transparent animate-spin"></div>
          <p className="text-green-800">Loading badge system...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="max-w-md p-10 text-center bg-white border border-red-200 rounded-3xl shadow">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold text-green-800">Please Log In</h2>
          <p className="mb-6 text-gray-600">You need to be logged in to generate visitor badges.</p>
          <button onClick={() => navigate('/login')} className="px-8 py-4 font-semibold text-white bg-green-700 hover:bg-green-800 rounded-2xl transition">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role?.toLowerCase())) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">
        <div className="max-w-md p-10 text-center bg-white border border-red-200 rounded-3xl shadow">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold text-green-800">Access Denied</h2>
          <p className="mb-8 text-gray-600">Only authorized staff can generate visitor badges.</p>
          <button onClick={() => navigate('/dashboard')} className="px-8 py-4 font-semibold text-white bg-green-700 hover:bg-green-800 rounded-2xl transition">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const [visitorData, setVisitorData] = useState({
    visitorName: '',
    visitorId: '',
    purpose: '',
    host: '',
    hostOffice: '',
    expiryHours: 2,
  });

  const [generatedBadge, setGeneratedBadge] = useState(null);
  const [showBadge, setShowBadge] = useState(false);
  const [notificationSent, setNotificationSent] = useState(false);

  // ==================== HANDLERS ====================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setVisitorData(prev => ({ ...prev, [name]: value }));
  };

  const generateBadge = (e) => {
    e.preventDefault();

    if (!visitorData.visitorName || !visitorData.purpose || !visitorData.host) {
      alert("Please fill in Visitor Name, Purpose, and Host");
      return;
    }

    const expiryTime = new Date(Date.now() + visitorData.expiryHours * 60 * 60 * 1000);

    const badge = {
      id: `B-${Math.floor(100000 + Math.random() * 900000)}`,
      ...visitorData,
      issuedAt: new Date().toLocaleString(),
      expiresAt: expiryTime.toLocaleString(),
      issuedBy: `${user?.first_name || ''} ${user?.surname || ''}`.trim() || 'Receptionist',
      status: 'Active',
    };

    setGeneratedBadge(badge);
    setShowBadge(true);
    setNotificationSent(false);

    // Send real-time notification to the respective office
    sendOfficeNotification(badge);
  };

  const sendOfficeNotification = (badge) => {
    const targetRole = officeNotificationMap[badge.hostOffice];

    if (targetRole) {
      socket.emit('visitor-badge-generated', {
        badge,
        targetRole,
        message: `New Visitor: ${badge.visitorName} is coming to ${badge.hostOffice}`,
        host: badge.host,
        timestamp: new Date().toISOString(),
      });
      setNotificationSent(true);
    }
  };

  const printBadge = () => {
    if (!generatedBadge) return;

    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Visitor Badge - ${generatedBadge.visitorName}</title>
          <style>
            @page { size: auto; margin: 15mm; }
            body { 
              font-family: Arial, sans-serif; 
              padding: 20px; 
              background: #f8fafc; 
              text-align: center;
            }
            .badge { 
              border: 6px solid #166534; 
              padding: 40px 30px; 
              max-width: 500px; 
              margin: 0 auto; 
              background: white; 
              border-radius: 20px; 
              box-shadow: 0 20px 50px rgba(0,0,0,0.15);
            }
            h1 { 
              color: #166534; 
              margin-bottom: 25px; 
              font-size: 28px;
            }
            .qr-container {
              margin: 25px 0 35px;
              display: flex;
              justify-content: center;
            }
            .details {
              text-align: left; 
              font-size: 17px; 
              line-height: 1.8;
              color: #1f2937;
            }
            .footer {
              margin-top: 40px; 
              font-size: 14px; 
              color: #555; 
              line-height: 1.6;
            }
          </style>
        </head>
        <body>
          <div class="badge">
            <h1>MANSON SECURITY - Visitor Badge</h1>
            
            <div class="qr-container">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=Visitor:${generatedBadge.visitorName}|ID:${generatedBadge.id}|Host:${generatedBadge.host}" 
                   alt="Visitor QR Code" />
            </div>

            <div class="details">
              <p><strong>Badge ID:</strong> ${generatedBadge.id}</p>
              <p><strong>Name:</strong> ${generatedBadge.visitorName}</p>
              <p><strong>Purpose:</strong> ${generatedBadge.purpose}</p>
              <p><strong>Host:</strong> ${generatedBadge.host}</p>
              <p><strong>Issued:</strong> ${generatedBadge.issuedAt}</p>
              <p><strong>Expires:</strong> ${generatedBadge.expiresAt}</p>
            </div>
            
            <div class="footer">
              This badge is valid for ${generatedBadge.expiryHours} hour(s) only.<br>
              Please return to reception upon expiry.<br>
              <strong>Issued by:</strong> ${generatedBadge.issuedBy}
            </div>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 700);
  };

  const resetForm = () => {
    setShowBadge(false);
    setGeneratedBadge(null);
    setNotificationSent(false);
    setVisitorData({
      visitorName: '',
      visitorId: '',
      purpose: '',
      host: '',
      hostOffice: '',
      expiryHours: 2,
    });
  };

  // ==================== RENDER ====================
  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">
      <div className="max-w-4xl mx-auto px-6 pt-10">
        <div className="flex items-center justify-between mb-10">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 px-6 py-3 font-medium text-white bg-green-700 hover:bg-green-800 rounded-2xl transition">
            <ArrowLeft size={20} />
            Back to Dashboard
          </button>

          <h1 className="flex items-center gap-3 text-4xl font-bold tracking-tight">
            <QrCode className="w-10 h-10 text-green-600" />
            Visitor Badge Generation
          </h1>
        </div>

        {!showBadge ? (
          <form onSubmit={generateBadge} className="p-10 bg-white rounded-3xl shadow border border-gray-200">
            <h2 className="mb-8 text-3xl font-semibold text-green-800">Generate Visitor Badge</h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">Visitor Full Name *</label>
                <input type="text" name="visitorName" value={visitorData.visitorName} onChange={handleChange} required className="w-full p-4 bg-gray-50 border border-gray-300 rounded-2xl focus:border-green-600" placeholder="Enter visitor full name" />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">Visitor ID (Optional)</label>
                <input type="text" name="visitorId" value={visitorData.visitorId} onChange={handleChange} className="w-full p-4 bg-gray-50 border border-gray-300 rounded-2xl focus:border-green-600" placeholder="ID123456" />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">Purpose of Visit *</label>
                <input type="text" name="purpose" value={visitorData.purpose} onChange={handleChange} required className="w-full p-4 bg-gray-50 border border-gray-300 rounded-2xl focus:border-green-600" placeholder="Meeting with Director" />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">Host Name *</label>
                <input type="text" name="host" value={visitorData.host} onChange={handleChange} required className="w-full p-4 bg-gray-50 border border-gray-300 rounded-2xl focus:border-green-600" placeholder="Mr. Michael Jakael" />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">Host Office</label>
                <select name="hostOffice" value={visitorData.hostOffice} onChange={handleChange} className="w-full p-4 bg-gray-50 border border-gray-300 rounded-2xl focus:border-green-600">
                  <option value="">Select Office</option>
                  <option value="Director Office">Director Office</option>
                  <option value="Accounts Office">Accounts Office</option>
                  <option value="HR Office">HR Office</option>
                  <option value="General Manager Office">General Manager Office</option>
                </select>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">Badge Validity (Hours)</label>
                <input type="number" name="expiryHours" value={visitorData.expiryHours} onChange={handleChange} min="1" max="8" className="w-full p-4 bg-gray-50 border border-gray-300 rounded-2xl focus:border-green-600" />
              </div>
            </div>

            <button type="submit" className="mt-10 w-full py-5 bg-green-700 hover:bg-green-800 text-white rounded-2xl text-xl font-semibold flex items-center justify-center gap-3 transition">
              <QrCode size={24} />
              Generate Badge with QR Code
            </button>
          </form>
        ) : (
          <div className="p-10 text-center bg-white rounded-3xl shadow border border-gray-200">
            <h2 className="mb-8 text-3xl font-bold text-green-800">Visitor Badge Generated Successfully</h2>

            {notificationSent && (
              <div className="mb-6 inline-flex items-center gap-2 px-6 py-3 bg-emerald-100 text-emerald-700 rounded-2xl">
                <Bell size={20} /> Notification sent to the respective office
              </div>
            )}

            {/* Badge Preview */}
            <div className="inline-block p-10 mb-10 bg-white shadow-2xl rounded-3xl border border-green-200">
              <QRCodeSVG value={`Visitor:${generatedBadge.visitorName}|ID:${generatedBadge.id}|Host:${generatedBadge.host}`} size={260} level="H" className="mx-auto mb-8" />
              <div className="space-y-3 text-left text-lg max-w-md mx-auto">
                <p><strong>Badge ID:</strong> {generatedBadge.id}</p>
                <p><strong>Name:</strong> {generatedBadge.visitorName}</p>
                <p><strong>Purpose:</strong> {generatedBadge.purpose}</p>
                <p><strong>Host:</strong> {generatedBadge.host}</p>
                <p><strong>Valid Until:</strong> {generatedBadge.expiresAt}</p>
              </div>
            </div>

            <div className="flex justify-center gap-6">
              <button onClick={printBadge} className="flex items-center gap-3 px-10 py-5 bg-green-700 hover:bg-green-800 text-white rounded-2xl font-semibold text-lg transition">
                <Printer size={28} /> Print Badge
              </button>
              <button onClick={resetForm} className="flex items-center gap-3 px-10 py-5 bg-gray-200 hover:bg-gray-300 text-green-800 rounded-2xl font-semibold text-lg transition">
                Generate New Badge
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BadgeGeneration;