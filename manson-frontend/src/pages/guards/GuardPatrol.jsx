// src/pages/GuardPatrol.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CheckCircle, AlertTriangle, Clock, MapPin, Save } from 'lucide-react';

const GuardPatrol = () => {
  const { user, isLoading, isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const [checklist, setChecklist] = useState({
    doors: true,
    lights: true,
    gates: true,
    perimeter: true,
    cctv: true,
    alarms: true,
    visitors: true
  });
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleCheck = (key) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const submitPatrol = async () => {
    setLoading(true);
    setStatus('');

    try {
      const response = await fetch('http://localhost:5001/api/patrols', {  
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          checklist,
          notes,
          timestamp: new Date().toISOString()
        })
      });

      if (!response.ok) throw new Error('Submission failed');

      setStatus('Patrol report submitted successfully!');
      setTimeout(() => navigate('/dashboard'), 1800);
    } catch (err) {
      console.error(err);
      setStatus('Failed to submit patrol report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-green-700 rounded-full border-t-transparent animate-spin"></div>
          <p className="font-medium text-green-800">Loading patrol checklist...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-6">
        <div className="w-full max-w-md p-10 text-center bg-white border border-green-100 shadow-xl rounded-3xl">
          <AlertTriangle className="w-20 h-20 mx-auto mb-6 text-red-500" />
          <h2 className="mb-3 text-3xl font-bold text-green-900">Access Denied</h2>
          <p className="mb-8 text-green-700">You must be logged in to perform a patrol.</p>
          <button 
            onClick={() => navigate('/login')} 
            className="w-full py-4 font-semibold text-white transition bg-green-700 hover:bg-green-800 rounded-2xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">
      <div className="max-w-2xl px-6 pt-8 mx-auto">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-3">
            <div className="p-3 text-green-700 bg-green-100 rounded-2xl">
              <MapPin className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-green-900">Patrol Checklist</h1>
              <div className="flex items-center gap-2 mt-1 text-green-600">
                <Clock className="w-4 h-4" />
                <span>{new Date().toLocaleDateString('en-GB', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</span>
              </div>
            </div>
          </div>
          <p className="text-green-600">Complete all checks and submit your patrol report</p>
        </div>

        <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
          {/* Checklist Items */}
          <div className="mb-10 space-y-4">
            {Object.keys(checklist).map((item) => (
              <div
                key={item}
                onClick={() => toggleCheck(item)}
                className={`flex items-center justify-between px-6 py-5 rounded-2xl border cursor-pointer transition-all
                  ${checklist[item] 
                    ? 'border-green-200 bg-green-50 hover:bg-green-100' 
                    : 'border-red-200 bg-red-50 hover:bg-red-100'}`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-xl font-medium capitalize">
                    {item.replace('_', ' ')}
                  </span>
                </div>
                
                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-all
                  ${checklist[item] 
                    ? 'bg-green-600 text-white' 
                    : 'bg-red-100 text-red-600'}`}>
                  {checklist[item] ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <span className="text-xl">✕</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Notes Section */}
          <div>
            <label className="block mb-3 text-sm font-semibold text-green-700">
              Additional Notes / Observations
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Report any issues, incidents, or important observations..."
              className="w-full h-36 p-6 bg-white border border-green-200 rounded-3xl focus:outline-none focus:border-green-600 resize-y min-h-[140px] text-green-800"
            />
          </div>

          {/* Submit Button */}
          <button
            onClick={submitPatrol}
            disabled={loading}
            className="mt-10 w-full flex items-center justify-center gap-3 py-5 text-xl font-semibold bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white rounded-3xl transition-all active:scale-[0.985] shadow-md"
          >
            {loading ? (
              <>
                <div className="w-6 h-6 border-4 rounded-full border-white/30 border-t-white animate-spin"></div>
                Submitting Report...
              </>
            ) : (
              <>
                Submit Patrol Report
                <Save className="w-6 h-6" />
              </>
            )}
          </button>

          {/* Status Message */}
          {status && (
            <div className={`mt-6 p-5 rounded-2xl text-center font-medium border ${
              status.includes('successfully') 
                ? 'bg-green-50 border-green-200 text-green-800' 
                : 'bg-red-50 border-red-200 text-red-700'
            }`}>
              {status}
            </div>
          )}

          {/* Back Button */}
          <button
            onClick={() => navigate('/guardclock')}
            className="block mx-auto mt-8 font-medium text-green-600 transition hover:text-green-800"
          >
            ← Back to Clock-In
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuardPatrol;