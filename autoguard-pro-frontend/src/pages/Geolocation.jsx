// src/components/Geolocation.jsx
import React, { useState, useEffect } from 'react';

const Geolocation = () => {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [watchId, setWatchId] = useState(null);

  const getCurrentLocation = () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,     // Real accuracy from GPS
          altitude: pos.coords.altitude,
          speed: pos.coords.speed,
          timestamp: new Date(pos.timestamp).toLocaleString(),
        });
        setLoading(false);
      },
      (err) => {
        setError(getErrorMessage(err.code));
        setLoading(false);
      },
      {
        enableHighAccuracy: true,   // Use GPS for maximum accuracy
        timeout: 8000,              // Shorter timeout for fresher data
        maximumAge: 0,              // Always get fresh location
      }
    );
  };

  const startWatchingLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          altitude: pos.coords.altitude,
          speed: pos.coords.speed,
          timestamp: new Date(pos.timestamp).toLocaleString(),
        });
      },
      (err) => setError(getErrorMessage(err.code)),
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );
    setWatchId(id);
  };

  const stopWatchingLocation = () => {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
  };

  const getErrorMessage = (code) => {
    switch (code) {
      case 1: return "Permission denied. Please allow location access.";
      case 2: return "Position unavailable. Please try again.";
      case 3: return "Location request timed out.";
      default: return "An unknown error occurred.";
    }
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [watchId]);

  return (
    <div className="space-y-6">
      {/* Full Width Action Buttons */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          onClick={getCurrentLocation}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-6 py-4 text-base font-medium text-white transition-all bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 rounded-2xl"
        >
          {loading ? 'Getting Location...' : '📍 Get Current Location'}
        </button>

        <button
          onClick={startWatchingLocation}
          className="flex items-center justify-center gap-2 px-6 py-4 text-base font-medium text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
        >
          🔴 Start Live Tracking
        </button>

        <button
          onClick={stopWatchingLocation}
          disabled={!watchId}
          className="flex items-center justify-center gap-2 px-6 py-4 text-base font-medium text-white transition-all bg-red-600 hover:bg-red-700 disabled:bg-red-800 disabled:cursor-not-allowed rounded-2xl"
        >
          ⏹️ Stop Tracking
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 text-sm text-red-400 border border-red-800 bg-red-950/80 rounded-2xl">
          ⚠️ {error}
        </div>
      )}

      {/* Location Information Card - More Accurate */}
      {position && (
        <div className="space-y-5 bg-gray-900 border border-gray-700 rounded-3xl p-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-3 text-2xl font-semibold text-emerald-400">
              📍 Your Current Location
            </h3>
            <div className="px-3 py-1 text-xs rounded-full bg-emerald-900/50 text-emerald-400">
              High Accuracy Mode
            </div>
          </div>

          <div className="space-y-4 text-lg">
            <div className="flex justify-between pb-3 border-b border-gray-800">
              <span className="text-gray-400">Latitude</span>
              <span className="font-mono text-white">{position.latitude.toFixed(6)}°</span>
            </div>
            <div className="flex justify-between pb-3 border-b border-gray-800">
              <span className="text-gray-400">Longitude</span>
              <span className="font-mono text-white">{position.longitude.toFixed(6)}°</span>
            </div>
            
            {/* Real Accuracy Display */}
            <div className="flex justify-between pb-3 border-b border-gray-800">
              <span className="text-gray-400">Accuracy</span>
              <span className="font-mono font-semibold text-emerald-400">
                ±{position.accuracy.toFixed(0)} metres radius
              </span>
            </div>

            {position.altitude && (
              <div className="flex justify-between pb-3 border-b border-gray-800">
                <span className="text-gray-400">Altitude</span>
                <span className="font-mono text-white">{position.altitude.toFixed(1)} m</span>
              </div>
            )}
            {position.speed && (
              <div className="flex justify-between pb-3 border-b border-gray-800">
                <span className="text-gray-400">Speed</span>
                <span className="font-mono text-white">{position.speed.toFixed(1)} m/s</span>
              </div>
            )}
            <div className="flex justify-between pt-2">
              <span className="text-gray-400">Time</span>
              <span className="font-mono text-white">{position.timestamp}</span>
            </div>
          </div>

          {/* Google Maps Button */}
          <a
            href={`https://www.google.com/maps?q=${position.latitude},${position.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center block w-full gap-2 py-4 mt-6 text-base font-semibold text-center text-white transition-all bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-2xl"
          >
            📍 View on Google Maps
          </a>
        </div>
      )}

      {/* Placeholder */}
      {!position && !error && !loading && (
        <div className="py-12 text-center text-gray-500">
          Click "Get Current Location" to fetch your precise location
        </div>
      )}
    </div>
  );
};

export default Geolocation;