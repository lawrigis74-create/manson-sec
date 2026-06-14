// src/pages/GuardClock.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  Clock, MapPin, CheckCircle, AlertTriangle, 
  ArrowLeft, Loader2 
} from 'lucide-react';
import axios from 'axios';

const GuardClock = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [countdown, setCountdown] = useState(1800); // 30 minutes
  const [isWindowOpen, setIsWindowOpen] = useState(false);
  const [clockType, setClockType] = useState('IN');
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  // Countdown & Clock Window Logic
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => prev <= 0 ? 1800 : prev - 1);
    }, 1000);

    const checkWindow = () => {
      const minutes = new Date().getMinutes();
      setIsWindowOpen(minutes >= 0 && minutes <= 30);
    };

    checkWindow();
    const interval = setInterval(checkWindow, 30000);

    return () => {
      clearInterval(timer);
      clearInterval(interval);
    };
  }, []);

  const getCurrentPosition = () => {
    setLoading(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        });
        setLoading(false);
      },
      (err) => {
        setError("❌ Please enable GPS location access and try again.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handleClock = async () => {
  if (!position) return setError("Please capture your location first");
  
  setLoading(true);
  setError('');
  
  const endpoints = [
    '/api/clock',
    '/api/shifts/clock',
    '/api/shifts/clock-in-out',
    '/api/guards/clock'
  ];

  let finalResponse = null;
  let lastErrorMessage = "";

  for (const endpoint of endpoints) {
    try {
      // 1. Actually use the 'endpoint' variable from the loop
      const res = await axios.post(endpoint, {
        latitude: position.latitude,
        longitude: position.longitude,
        clock_type: clockType,
        timestamp: new Date().toISOString()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      finalResponse = res;
      break; // Exit loop if we get a 200/201
    } catch (e) {
      // 2. Capture the specific backend message (e.g., "Already clocked IN")
      lastErrorMessage = e.response?.data?.message || e.message;
      console.warn(`Failed at ${endpoint}:`, lastErrorMessage);
      
      // If the error is a 400 (Validation error), don't keep trying other routes
      if (e.response?.status === 400) break; 
    }
  }

  if (finalResponse?.status === 200 || finalResponse?.status === 201) {
    setStatus(`✅ Successfully Clocked ${clockType}`);
    setTimeout(() => navigate('/guard-dashboard'), 1600);
  } else {
    setLoading(false);
    setError(lastErrorMessage || "Clocking service not available.");
  }
};

  const minutesLeft = Math.floor(countdown / 60);
  const secondsLeft = countdown % 60;

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      <div className="max-w-lg p-6 pt-10 mx-auto">
        
        {/* Back Button & Header */}
        <div className="flex items-center justify-between mb-8">
          <button 
            onClick={() => navigate('/guard-dashboard')}
            className="flex items-center gap-2 font-medium text-green-700 hover:text-green-800"
          >
            <ArrowLeft size={24} />
            Dashboard
          </button>
          <div>
            <p className="text-sm text-green-600">Logged in as</p>
            <p className="font-semibold">{user?.first_name || user?.full_name}</p>
          </div>
        </div>

        <h1 className="mb-2 text-4xl font-bold text-center text-green-800">Guard Clock</h1>
        <p className="mb-10 text-center text-green-600">Manson Security Services</p>

        {/* Clock Window */}
        <div className="p-8 mb-8 text-center bg-white border border-green-100 shadow-sm rounded-3xl">
          <div className="mb-2 font-mono text-6xl font-bold text-green-700">
            {minutesLeft}:{secondsLeft.toString().padStart(2, '0')}
          </div>
          <p className="mb-6 text-green-600">Time remaining in window</p>
          
          <div className={`inline-flex px-8 py-3 rounded-2xl text-sm font-bold
            ${isWindowOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
            {isWindowOpen ? '🟢 CLOCKING WINDOW OPEN' : '🔴 WINDOW CLOSED'}
          </div>
        </div>

        {/* Location */}
        <div className="mb-8">
          <button
            onClick={getCurrentPosition}
            disabled={loading}
            className="flex items-center justify-center w-full gap-3 py-5 text-lg font-semibold text-white transition-all bg-green-700 hover:bg-green-800 rounded-3xl disabled:opacity-70"
          >
            <MapPin size={24} />
            {position ? '✅ Location Captured' : 'Capture Current Location'}
          </button>

          {position && (
            <div className="p-5 mt-4 text-sm bg-white border border-green-100 rounded-2xl">
              <p><strong>Latitude:</strong> {position.latitude.toFixed(6)}</p>
              <p><strong>Longitude:</strong> {position.longitude.toFixed(6)}</p>
            </div>
          )}
        </div>

        {/* Clock Type */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <button
            onClick={() => setClockType('IN')}
            className={`py-6 rounded-3xl font-bold text-xl border-2 transition-all
              ${clockType === 'IN' ? 'border-green-700 bg-green-50 text-green-800' : 'border-transparent bg-white hover:bg-gray-50'}`}
          >
            CLOCK IN
          </button>
          <button
            onClick={() => setClockType('OUT')}
            className={`py-6 rounded-3xl font-bold text-xl border-2 transition-all
              ${clockType === 'OUT' ? 'border-red-600 bg-red-50 text-red-700' : 'border-transparent bg-white hover:bg-gray-50'}`}
          >
            CLOCK OUT
          </button>
        </div>

        {/* Submit Button */}
        <button
          onClick={handleClock}
          disabled={!position || !isWindowOpen || loading}
          className="flex items-center justify-center w-full gap-3 py-6 text-2xl font-bold text-white shadow-lg bg-gradient-to-r from-green-700 to-emerald-700 rounded-3xl hover:from-green-800 hover:to-emerald-800 disabled:opacity-50 shadow-green-700/30"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={28} />
              Processing...
            </>
          ) : (
            <>
              Confirm Clock {clockType}
              <CheckCircle size={28} />
            </>
          )}
        </button>

        {/* Messages */}
        {status && (
          <div className="p-5 mt-6 font-medium text-center text-green-700 border border-green-200 bg-green-50 rounded-2xl">
            {status}
          </div>
        )}

        {error && (
          <div className="p-5 mt-6 text-center text-red-700 border border-red-200 bg-red-50 rounded-2xl">
            {error}
          </div>
        )}

        <p className="mt-10 text-sm text-center text-green-600">
          You must be within 100 meters of your assigned site
        </p>
      </div>
    </div>
  );
};

export default GuardClock;