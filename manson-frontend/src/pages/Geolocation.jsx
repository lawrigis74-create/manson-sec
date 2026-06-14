// src/pages/Geolocation.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  MapPin, RefreshCw, Eye, Users, Play, Square, AlertCircle 
} from 'lucide-react';

const Geolocation = () => {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase() || '';

  const isAdminOrDirector = ['director', 'admin'].includes(role);

  const [myPosition, setMyPosition] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [watchId, setWatchId] = useState(null);
  const [liveMode, setLiveMode] = useState(false);

  // Get Current User Location
  const getCurrentLocation = () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPos = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: new Date(),
        };
        setMyPosition(newPos);
        setLoading(false);
      },
      (err) => {
        setError("Failed to get location. Please allow access.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Live Tracking
  const toggleLiveTracking = () => {
    if (liveMode) {
      if (watchId) navigator.geolocation.clearWatch(watchId);
      setLiveMode(false);
      setWatchId(null);
    } else {
      const id = navigator.geolocation.watchPosition(
        (pos) => {
          setMyPosition({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: new Date(),
          });
        },
        (err) => console.error("Live tracking error:", err),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
      setWatchId(id);
      setLiveMode(true);
    }
  };

  // Fetch All Users' Locations (Admin & Director Only)
  const fetchAllUsersLocations = async () => {
    if (!isAdminOrDirector) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/geolocation/all', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setAllUsers(data.users || data || []);
      }
    } catch (err) {
      console.error("Failed to fetch users locations", err);
    }
  };

  useEffect(() => {
    getCurrentLocation();
    if (isAdminOrDirector) fetchAllUsersLocations();
  }, [isAdminOrDirector]);

  const openInGoogleMaps = (lat, lng, name = "Location") => {
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="flex items-center gap-4 text-4xl font-bold text-green-900">
              <MapPin size={40} className="text-green-700" />
              Live Geolocation Tracking
            </h1>
            <p className="mt-2 text-lg text-green-700">
              {isAdminOrDirector 
                ? "Monitor all guards & staff in real-time" 
                : "Track your current location"}
            </p>
          </div>

          <div className="flex gap-4">
            <button
              onClick={getCurrentLocation}
              disabled={loading}
              className="flex items-center gap-3 px-6 py-3 text-white transition-all bg-green-700 hover:bg-green-800 rounded-2xl"
            >
              <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
              Refresh My Location
            </button>

            <button
              onClick={toggleLiveTracking}
              className={`flex items-center gap-3 px-6 py-3 rounded-2xl transition-all font-medium text-white
                ${liveMode ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
            >
              {liveMode ? <Square size={20} /> : <Play size={20} />}
              {liveMode ? 'Stop Live Tracking' : 'Start Live Tracking'}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-3 p-4 mb-8 text-red-700 border border-red-200 bg-red-50 rounded-2xl">
            <AlertCircle size={24} />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* My Current Location */}
          <div className="p-8 bg-white border border-green-100 shadow-sm lg:col-span-5 rounded-3xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-900">
              📍 My Current Location
            </h2>

            {myPosition ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6 text-lg">
                  <div className="p-5 bg-green-50 rounded-2xl">
                    <p className="text-sm text-green-600">Latitude</p>
                    <p className="font-mono font-bold text-green-900">{myPosition.latitude.toFixed(6)}</p>
                  </div>
                  <div className="p-5 bg-green-50 rounded-2xl">
                    <p className="text-sm text-green-600">Longitude</p>
                    <p className="font-mono font-bold text-green-900">{myPosition.longitude.toFixed(6)}</p>
                  </div>
                </div>

                <div className="p-5 bg-green-50 rounded-2xl">
                  <p className="text-sm text-green-600">Accuracy</p>
                  <p className="text-2xl font-semibold text-green-700">
                    ±{myPosition.accuracy ? myPosition.accuracy.toFixed(0) : 'N/A'} meters
                  </p>
                </div>

                <button
                  onClick={() => openInGoogleMaps(myPosition.latitude, myPosition.longitude)}
                  className="flex items-center justify-center w-full gap-3 py-4 font-medium text-white transition bg-green-700 hover:bg-green-800 rounded-2xl"
                >
                  <Eye size={22} />
                  View on Google Maps
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 text-green-600">
                Click "Refresh My Location" to start
              </div>
            )}
          </div>

          {/* All Users Live Locations - Admin & Director Only */}
          {isAdminOrDirector && (
            <div className="p-8 bg-white border border-green-100 shadow-sm lg:col-span-7 rounded-3xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="flex items-center gap-3 text-2xl font-semibold text-green-900">
                  <Users size={28} /> All Staff Locations
                </h2>
                <button
                  onClick={fetchAllUsersLocations}
                  className="flex items-center gap-2 text-green-700 hover:text-green-900"
                >
                  <RefreshCw size={18} /> Refresh
                </button>
              </div>

              {allUsers.length > 0 ? (
                <div className="max-h-[600px] overflow-y-auto pr-2 space-y-4">
                  {allUsers.map((staff, idx) => (
                    <div key={idx} className="flex items-center justify-between p-5 transition bg-green-50 hover:bg-green-100 rounded-2xl">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-12 h-12 text-xl bg-green-200 rounded-full">
                          👤
                        </div>
                        <div>
                          <p className="font-semibold text-green-900">{staff.name || staff.first_name}</p>
                          <p className="text-sm text-green-600">{staff.role}</p>
                        </div>
                      </div>

                      {staff.latitude && staff.longitude ? (
                        <div className="text-right">
                          <button
                            onClick={() => openInGoogleMaps(staff.latitude, staff.longitude, staff.name)}
                            className="flex items-center gap-2 px-6 py-3 text-white transition bg-green-700 rounded-2xl hover:bg-green-800"
                          >
                            <MapPin size={18} />
                            Track on Map
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-amber-600">Location not available</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 text-green-600">
                  No live locations available at the moment
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Geolocation;