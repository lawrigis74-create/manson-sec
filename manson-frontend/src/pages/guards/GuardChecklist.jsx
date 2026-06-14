// src/pages/guards/GuardChecklist.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';

const API_BASE = 'http://localhost:5001/api/guards';

const GuardChecklist = () => {
  const { patrolId: paramPatrolId } = useParams();
  const navigate = useNavigate();

  const patrolId = paramPatrolId || `PATROL-${Date.now().toString().slice(-6)}`;

  const [checklist, setChecklist] = useState({
    uniform: false, id_card: false, torch: false, radio: false,
    gate_locked: false, visitors_log: false, incident_report: '', remarks: '',
  });

  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('form'); // 'form', 'submitted', 'qr'
  const [message, setMessage] = useState({ type: '', text: '' });
  const [qrData, setQrData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setChecklist(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async () => {
    const token = getToken();
    if (!token) {
      setMessage({ type: 'error', text: 'Please login again.' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.post(`${API_BASE}/checklist/${patrolId}`, checklist, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const qrPayload = {
        type: "guard_checklist_approval",
        patrolId: patrolId,
        submittedAt: new Date().toISOString(),
        checklist: checklist,
        status: "Pending Approval"
      };

      setQrData(qrPayload);
      setStage('submitted');

      // Show success message briefly then show QR
      setTimeout(() => {
        setStage('qr');
        setTimeLeft(30);
      }, 1500);

    } catch (err) {
      console.error(err);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit checklist'
      });
    } finally {
      setLoading(false);
    }
  };

  // QR Code Timer
  useEffect(() => {
    let timer;
    if (stage === 'qr' && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (stage === 'qr' && timeLeft === 0) {
      setMessage({ type: 'error', text: 'QR Code has expired. Please submit again.' });
    }
    return () => clearTimeout(timer);
  }, [stage, timeLeft]);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="p-8 bg-white border border-green-100 shadow-lg rounded-3xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-green-800">Guard Daily Checklist</h1>
            <p className="mt-2 text-green-700">
              Patrol ID: <span className="font-semibold">{patrolId}</span>
            </p>
          </div>

          {message.text && (
            <div className={`mb-6 p-4 rounded-2xl text-center ${
              message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {message.text}
            </div>
          )}

          {/* Stage 1: Form */}
          {stage === 'form' && (
            <>
              <div className="mb-10 space-y-4">
                {[
                  { name: 'uniform', label: 'Proper Uniform Worn' },
                  { name: 'id_card', label: 'ID Card Visible' },
                  { name: 'torch', label: 'Torch / Flashlight Available' },
                  { name: 'radio', label: 'Radio / Communication Device' },
                  { name: 'gate_locked', label: 'All Gates Secured' },
                  { name: 'visitors_log', label: 'Visitors Log Updated' },
                ].map(item => (
                  <label key={item.name} className="flex items-center gap-4 p-5 border border-green-100 cursor-pointer rounded-2xl hover:bg-green-50">
                    <input type="checkbox" name={item.name} checked={checklist[item.name]} onChange={handleChange} className="w-6 h-6 accent-green-700" />
                    <span className="text-lg">{item.label}</span>
                  </label>
                ))}
              </div>

              <div className="mb-8 space-y-6">
                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">Incident Report</label>
                  <textarea name="incident_report" value={checklist.incident_report} onChange={handleChange} rows={3} className="w-full px-4 py-3 border border-green-200 rounded-2xl" placeholder="No incidents reported..." />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">General Remarks</label>
                  <textarea name="remarks" value={checklist.remarks} onChange={handleChange} rows={4} className="w-full px-4 py-3 border border-green-200 rounded-2xl" placeholder="Everything was in order..." />
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full py-5 text-xl font-bold text-white bg-green-700 hover:bg-green-800 rounded-2xl disabled:opacity-70"
              >
                {loading ? 'Submitting...' : 'Submit Guard Checklist'}
              </button>
            </>
          )}

          {/* Stage 2: QR Code */}
          {stage === 'qr' && qrData && (
            <div className="py-8 text-center">
              <div className="mb-6 text-5xl">✅</div>
              <h2 className="mb-2 text-2xl font-semibold">Checklist Submitted!</h2>
              <p className="mb-8 text-green-600">Show this QR Code to your Supervisor</p>

              <div className="inline-block p-6 mb-6 bg-white border-4 border-green-300 shadow-xl rounded-3xl">
                <QRCodeSVG 
                  value={JSON.stringify(qrData)} 
                  size={280}
                  level="H"
                />
              </div>

              <div className="text-lg font-medium text-red-600">
                QR Code expires in <span className="font-bold">{timeLeft}</span> seconds
              </div>

              <button
                onClick={() => navigate('/supervisor-patrol')}
                className="px-8 py-3 mt-8 text-white bg-gray-600 rounded-2xl hover:bg-gray-700"
              >
                Back to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GuardChecklist;