// src/pages/GuardClock.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Clock, MapPin, CheckCircle, AlertTriangle } from 'lucide-react';

const GuardClock = () => {
  const { user, isLoading, isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const [countdown, setCountdown] = useState(1800); // 30 minutes in seconds
  const [isWindowOpen, setIsWindowOpen] = useState(false);
  const [status, setStatus] = useState(''); 
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState(null);
  const [clockType, setClockType] = useState('IN'); // IN or OUT

  // Countdown & Window Logic
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 0) {
          setIsWindowOpen(false);
          return 1800; // reset for next window
        }
        return prev - 1;
      });
    }, 1000);

    // Demo: window open in first 30 minutes of every hour
    const now = new Date();
    const minutes = now.getMinutes();
    setIsWindowOpen(minutes >= 0 && minutes <= 30);

    return () => clearInterval(timer);
  }, []);

  const getCurrentPosition = () => {
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ 
          lat: pos.coords.latitude, 
          lng: pos.coords.longitude 
        });
        setLoading(false);
      },
      (err) => {
        alert("❌ GPS permission denied. Please allow location access.");
        console.error(err);
        setLoading(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const handleClock = async () => {
    if (!position) {
      alert("Please get your location first");
      return;
    }

    if (!isWindowOpen) {
      alert("Clock window is currently closed");
      return;
    }

    setLoading(true);
    setStatus('');

    try {
      // Replace with your real backend endpoint when ready
      const res = await fetch('http://localhost:5001/api/clock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          latitude: position.lat,
          longitude: position.lng,
          clock_type: clockType
        })
      });

      const data = await res.json();

      if (res.ok) {
        setStatus(`✅ Clock ${clockType} successful!`);
        setTimeout(() => navigate('/guardpatrol'), 1500);
      } else {
        setStatus(`❌ ${data.error || 'Clock failed'}`);
      }
    } catch (err) {
      console.error(err);
      setStatus('❌ Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const minutesLeft = Math.floor(countdown / 60);
  const secondsLeft = countdown % 60;

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading clock system...</p>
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
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-white bg-gray-950">
      <div className="w-full max-w-md p-8 bg-gray-900 shadow-2xl rounded-3xl">
        <div className="flex justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold">👮 Guard Clock</h1>
            <p className="text-gray-400">6:30 AM – 6:30 PM Shift</p>
          </div>
          <Clock className="w-12 h-12 text-blue-500" />
        </div>

        {/* Countdown */}
        <div className="p-8 mb-8 text-center bg-gray-800 rounded-2xl">
          <div className="font-mono text-6xl font-bold text-green-400">
            {minutesLeft}:{secondsLeft.toString().padStart(2, '0')}
          </div>
          <p className="mt-2 text-gray-400">until clock window closes</p>
          <div className={`mt-4 inline-block px-6 py-2 rounded-full ${isWindowOpen ? 'bg-green-600' : 'bg-red-600'}`}>
            {isWindowOpen ? '✅ WINDOW OPEN' : '⏳ Wait for next window'}
          </div>
        </div>

        {/* Get Location Button */}
        <button
          onClick={getCurrentPosition}
          className="flex items-center justify-center w-full gap-3 py-5 mb-6 text-lg font-semibold bg-blue-600 hover:bg-blue-700 rounded-2xl disabled:opacity-70"
          disabled={loading}
        >
          <MapPin className="w-6 h-6" />
          {position ? '📍 Location Captured' : 'Get My GPS Location'}
        </button>

        {position && (
          <div className="p-4 mb-6 text-sm bg-gray-800 rounded-xl">
            Lat: {position.lat.toFixed(6)}<br />
            Lng: {position.lng.toFixed(6)}
          </div>
        )}

        {/* Clock IN / OUT Buttons */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => setClockType('IN')}
            className={`py-6 rounded-2xl font-bold text-xl ${clockType === 'IN' ? 'bg-green-600' : 'bg-gray-800'}`}
          >
            CLOCK IN
          </button>
          <button
            onClick={() => setClockType('OUT')}
            className={`py-6 rounded-2xl font-bold text-xl ${clockType === 'OUT' ? 'bg-red-600' : 'bg-gray-800'}`}
          >
            CLOCK OUT
          </button>
        </div>

        <button
          onClick={handleClock}
          disabled={!position || !isWindowOpen || loading}
          className="flex items-center justify-center w-full gap-3 py-6 mt-8 text-2xl font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 rounded-3xl"
        >
          {loading ? 'Verifying...' : `Confirm Clock ${clockType}`}
          <CheckCircle className="w-8 h-8" />
        </button>

        {status && (
          <div className={`mt-6 p-4 rounded-2xl text-center font-medium ${status.includes('✅') ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
            {status}
          </div>
        )}
      </div>

      <p className="mt-8 text-sm text-gray-500">Only accepted when within 100m of client site</p>
    </div>
  );
};

export default GuardClock;