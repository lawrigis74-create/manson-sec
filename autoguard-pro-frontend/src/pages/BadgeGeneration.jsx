// src/pages/BadgeGeneration.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { QrCode, ArrowLeft, Printer, AlertTriangle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const BadgeGeneration = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const allowedRoles = ['receptionist', 'admin', 'supervisor', 'director'];

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-violet-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading badge system...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-3xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold">Please Log In</h2>
          <p className="mb-6 text-gray-400">You need to be logged in to generate visitor badges.</p>
          <button 
            onClick={() => navigate('/login')} 
            className="px-8 py-4 font-bold text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Role access control
  if (!allowedRoles.includes(user.role?.toLowerCase())) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-3xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold">Access Denied</h2>
          <p className="mb-8 text-gray-400">
            Only Receptionist and authorized staff can generate visitor badges.
          </p>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-8 py-4 font-bold text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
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

  const handleChange = (e) => {
    setVisitorData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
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
      issuedBy: user?.first_name || user?.surname || 'Receptionist',
      status: 'Active',
    };

    setGeneratedBadge(badge);
    setShowBadge(true);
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
            @page { size: auto; margin: 20mm; }
            body { 
              font-family: Arial, sans-serif; 
              padding: 30px; 
              text-align: center; 
              background: #f8fafc; 
            }
            .badge { 
              border: 5px solid #8b5cf6; 
              padding: 40px 30px; 
              max-width: 480px; 
              margin: 0 auto; 
              background: white; 
              border-radius: 20px; 
              box-shadow: 0 15px 40px rgba(0,0,0,0.2);
            }
            h1 { 
              color: #8b5cf6; 
              margin-bottom: 30px; 
              font-size: 30px;
            }
            .qr-container {
              margin: 25px 0 35px;
              display: flex;
              justify-content: center;
            }
            img { 
              max-width: 300px; 
              height: auto; 
              image-rendering: crisp-edges;
              border: 2px solid #e5e7eb;
              padding: 8px;
              background: white;
            }
            .details {
              text-align: left; 
              font-size: 17px; 
              line-height: 1.7;
              color: #1f2937;
            }
            .footer {
              margin-top: 45px; 
              font-size: 15px; 
              color: #555; 
              line-height: 1.5;
            }
          </style>
        </head>
        <body>
          <div class="badge">
            <h1>AutoGuard Pro - Visitor Badge</h1>
            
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
              Please return to reception upon expiry.
            </div>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 800);
  };

  const resetForm = () => {
    setShowBadge(false);
    setGeneratedBadge(null);
    setVisitorData({
      visitorName: '',
      visitorId: '',
      purpose: '',
      host: '',
      hostOffice: '',
      expiryHours: 2,
    });
  };

  return (
    <div className="min-h-screen p-8 text-white bg-gray-950">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-6 py-3 font-medium text-white transition-all bg-gray-800 hover:bg-gray-700 rounded-2xl"
          >
            <ArrowLeft size={20} />
            Back to Dashboard
          </button>

          <h1 className="flex items-center gap-3 text-4xl font-bold">
            <QrCode className="w-10 h-10 text-violet-400" />
            Visitor Badge Generation
          </h1>
        </div>

        {!showBadge ? (
          // Form Section
          <form onSubmit={generateBadge} className="p-10 bg-gray-900 rounded-3xl">
            <h2 className="mb-8 text-3xl font-semibold text-violet-400">Generate Visitor Badge</h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Visitor Full Name *</label>
                <input
                  type="text"
                  name="visitorName"
                  value={visitorData.visitorName}
                  onChange={handleChange}
                  required
                  className="w-full p-4 text-white placeholder-gray-500 bg-gray-800 border border-gray-700 rounded-2xl focus:border-violet-500 focus:outline-none"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Visitor ID (Optional)</label>
                <input
                  type="text"
                  name="visitorId"
                  value={visitorData.visitorId}
                  onChange={handleChange}
                  className="w-full p-4 text-white placeholder-gray-500 bg-gray-800 border border-gray-700 rounded-2xl focus:border-violet-500 focus:outline-none"
                  placeholder="ID123456"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Purpose of Visit *</label>
                <input
                  type="text"
                  name="purpose"
                  value={visitorData.purpose}
                  onChange={handleChange}
                  required
                  className="w-full p-4 text-white placeholder-gray-500 bg-gray-800 border border-gray-700 rounded-2xl focus:border-violet-500 focus:outline-none"
                  placeholder="Meeting with Director"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Host Name *</label>
                <input
                  type="text"
                  name="host"
                  value={visitorData.host}
                  onChange={handleChange}
                  required
                  className="w-full p-4 text-white placeholder-gray-500 bg-gray-800 border border-gray-700 rounded-2xl focus:border-violet-500 focus:outline-none"
                  placeholder="Mr. Michael"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Host Office</label>
                <select
                  name="hostOffice"
                  value={visitorData.hostOffice}
                  onChange={handleChange}
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-violet-500 focus:outline-none"
                >
                  <option value="">Select Office</option>
                  <option value="Director Office">Director Office</option>
                  <option value="Accounts Office">Accounts Office</option>
                  <option value="HR Office">HR Office</option>
                  <option value="General Manager Office">General Manager Office</option>
                </select>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Badge Validity (Hours)</label>
                <input
                  type="number"
                  name="expiryHours"
                  value={visitorData.expiryHours}
                  onChange={handleChange}
                  min="1"
                  max="8"
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-10 w-full py-5 bg-violet-600 hover:bg-violet-700 rounded-2xl text-xl font-semibold flex items-center justify-center gap-3 transition-all active:scale-[0.985]"
            >
              <QrCode size={20} />
              Generate Badge with QR Code
            </button>
          </form>
        ) : (
          // Badge Preview
          <div className="p-10 text-center bg-gray-900 rounded-3xl">
            <h2 className="mb-8 text-3xl font-bold text-violet-400">Visitor Badge Generated Successfully</h2>

            <div className="inline-block p-10 mb-10 text-black bg-white shadow-2xl rounded-3xl">
              <QRCodeSVG 
                value={`Visitor:${generatedBadge.visitorName}|ID:${generatedBadge.id}|Host:${generatedBadge.host}`}
                size={240}
                level="H"
                includeMargin={true}
                className="mx-auto mb-8"
              />
              <div className="space-y-3 text-lg text-left">
                <p><strong>Badge ID:</strong> {generatedBadge.id}</p>
                <p><strong>Name:</strong> {generatedBadge.visitorName}</p>
                <p><strong>Purpose:</strong> {generatedBadge.purpose}</p>
                <p><strong>Host:</strong> {generatedBadge.host}</p>
                <p><strong>Valid Until:</strong> {generatedBadge.expiresAt}</p>
              </div>
            </div>

            <div className="flex justify-center gap-6">
              <button
                onClick={printBadge}
                className="flex items-center gap-3 px-10 py-5 bg-emerald-600 hover:bg-emerald-700 rounded-2xl font-semibold text-lg transition-all active:scale-[0.985]"
              >
                <Printer size={28} /> Print Badge
              </button>

              <button
                onClick={resetForm}
                className="flex items-center gap-3 px-10 py-5 bg-gray-700 hover:bg-gray-600 rounded-2xl font-semibold text-lg transition-all active:scale-[0.985]"
              >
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