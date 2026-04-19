// src/pages/GuardPatrol.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, AlertTriangle } from 'lucide-react';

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
      await fetch('http://localhost:5001/api/patrol', {   // Updated to port 5001
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          checklist,
          notes
        })
      });

      setStatus('✅ Patrol report submitted successfully!');
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (err) {
      console.error(err);
      setStatus(`❌ Failed to submit patrol report`);
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading patrol checklist...</p>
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
          <button 
            onClick={() => navigate('/login')} 
            className="px-8 py-4 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-6 text-white bg-gray-950">
      <div className="w-full max-w-md p-8 bg-gray-900 rounded-3xl">
        <div className="flex items-center gap-4 mb-8">
          <div className="text-4xl">📋</div>
          <div>
            <h1 className="text-4xl font-bold">Patrol Checklist</h1>
            <p className="text-gray-400">Timestamped automatically • {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="space-y-6">
          {Object.keys(checklist).map(item => (
            <div
              key={item}
              onClick={() => toggleCheck(item)}
              className={`flex items-center justify-between p-5 rounded-2xl cursor-pointer transition ${checklist[item] ? 'bg-green-900' : 'bg-red-900'}`}
            >
              <span className="text-lg capitalize">{item.replace('_', ' ')}</span>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${checklist[item] ? 'bg-green-500' : 'bg-red-500'}`}>
                {checklist[item] ? '✓' : '✕'}
              </div>
            </div>
          ))}

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional notes or issues found..."
            className="w-full h-32 p-5 text-white bg-gray-800 border border-gray-700 rounded-2xl"
          />
        </div>

        <button
          onClick={submitPatrol}
          disabled={loading}
          className="flex items-center justify-center w-full gap-3 py-6 mt-8 text-2xl font-bold bg-emerald-600 hover:bg-emerald-700 rounded-3xl disabled:opacity-50"
        >
          {loading ? 'Submitting...' : 'Submit Patrol Report'}
          <CheckCircle className="w-8 h-8" />
        </button>

        {status && (
          <div className={`mt-6 p-5 rounded-2xl text-center font-medium ${status.includes('✅') ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
            {status}
          </div>
        )}

        <button
          onClick={() => navigate('/guardclock')}
          className="block mx-auto mt-4 text-sm text-gray-400 underline"
        >
          ← Back to Clock-In
        </button>
      </div>
    </div>
  );
};

export default GuardPatrol;