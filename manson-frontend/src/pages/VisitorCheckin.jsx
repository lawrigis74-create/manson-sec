// src/pages/VisitorCheckin.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserCheck, ArrowLeft, AlertTriangle } from 'lucide-react';

const VisitorCheckin = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Allowed roles
  const allowedRoles = ['receptionist', 'admin', 'supervisor', 'director'];

  // Auth loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-cyan-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Not logged in
  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-2xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-2xl font-bold">Please Log In</h2>
          <p className="mb-6 text-gray-300">You need to be logged in to access Visitor Check-in.</p>
          <button 
            onClick={() => navigate('/login')} 
            className="px-8 py-4 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Role check
  if (!allowedRoles.includes(user.role?.toLowerCase())) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-2xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-2xl font-bold">Access Denied</h2>
          <p className="mb-6">Only Receptionist and authorized staff can access Visitor Management.</p>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-8 py-4 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const [formData, setFormData] = useState({
    visitorName: '',
    visitorId: '',
    purpose: '',
    host: '',
    hostOffice: '',
  });

  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [visitorRecord, setVisitorRecord] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCheckIn = (e) => {
    e.preventDefault();

    if (!formData.visitorName || !formData.purpose || !formData.host) {
      alert("Please fill Visitor Name, Purpose and Host");
      return;
    }

    const newRecord = {
      id: Date.now(),
      ...formData,
      checkInTime: new Date().toLocaleTimeString(),
      status: 'Checked In',
      badgeId: 'V-' + Math.floor(10000 + Math.random() * 90000),
    };

    setVisitorRecord(newRecord);
    setIsCheckedIn(true);

    alert(`✅ Visitor ${formData.visitorName} Checked In Successfully!\nBadge ID: ${newRecord.badgeId}`);
  };

  const handleCheckOut = () => {
    if (!visitorRecord) return;

    const checkOutTime = new Date().toLocaleTimeString();
    alert(`Visitor ${visitorRecord.visitorName} Checked Out at ${checkOutTime}`);

    // Reset form
    setFormData({
      visitorName: '',
      visitorId: '',
      purpose: '',
      host: '',
      hostOffice: '',
    });
    setIsCheckedIn(false);
    setVisitorRecord(null);
  };

  return (
    <div className="min-h-screen p-8 text-white bg-gradient-to-br from-gray-950 to-black">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-6 py-3 font-medium text-white transition-all bg-gray-700 hover:bg-gray-600 rounded-2xl"
          >
            <ArrowLeft size={20} />
            Back to Dashboard
          </button>
          <h1 className="flex items-center gap-3 text-4xl font-bold">
            <UserCheck className="w-10 h-10 text-cyan-400" />
            Visitor Check-in / Check-out
          </h1>
        </div>

        {!isCheckedIn ? (
          <form onSubmit={handleCheckIn} className="p-10 bg-gray-900 rounded-3xl">
            <h2 className="mb-8 text-2xl font-semibold text-cyan-400">New Visitor Registration</h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium">Visitor Full Name *</label>
                <input
                  type="text"
                  name="visitorName"
                  value={formData.visitorName}
                  onChange={handleChange}
                  required
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-cyan-500"
                  placeholder="Gisore"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Visitor ID / National ID</label>
                <input
                  type="text"
                  name="visitorId"
                  value={formData.visitorId}
                  onChange={handleChange}
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-cyan-500"
                  placeholder="ID123456"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Purpose of Visit *</label>
                <input
                  type="text"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  required
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-cyan-500"
                  placeholder="Meeting with Director"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Host Name *</label>
                <input
                  type="text"
                  name="host"
                  value={formData.host}
                  onChange={handleChange}
                  required
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-cyan-500"
                  placeholder="Mr. Michael"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-2 text-sm font-medium">Host Office / Department</label>
                <select
                  name="hostOffice"
                  value={formData.hostOffice}
                  onChange={handleChange}
                  className="w-full p-4 text-white bg-gray-800 border border-gray-700 rounded-2xl focus:border-cyan-500"
                >
                  <option value="">Select Office</option>
                  <option value="Director Office">1. Director Office</option>
                  <option value="Accounts Office">2. Accounts Office</option>
                  <option value="HR Office">3. HR Office</option>
                  <option value="General Manager">4. General Manager Office</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="flex items-center justify-center w-full gap-3 py-5 mt-10 text-xl font-semibold transition-all bg-cyan-600 hover:bg-cyan-700 rounded-2xl"
            >
              <UserCheck size={28} />
              Check In Visitor
            </button>
          </form>
        ) : (
          <div className="p-10 text-center border bg-emerald-900/30 border-emerald-700 rounded-3xl">
            <h2 className="mb-6 text-3xl font-bold text-emerald-400">Visitor Checked In Successfully!</h2>
            
            <div className="max-w-lg p-8 mx-auto mb-8 text-left bg-gray-900 rounded-2xl">
              <p><strong>Visitor:</strong> {visitorRecord.visitorName}</p>
              <p><strong>Badge ID:</strong> {visitorRecord.badgeId}</p>
              <p><strong>Purpose:</strong> {visitorRecord.purpose}</p>
              <p><strong>Host:</strong> {visitorRecord.host}</p>
              <p><strong>Check-in Time:</strong> {visitorRecord.checkInTime}</p>
            </div>

            <button
              onClick={handleCheckOut}
              className="px-12 py-5 text-xl font-semibold transition-all bg-red-600 hover:bg-red-700 rounded-2xl"
            >
              Check Out Visitor
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisitorCheckin;