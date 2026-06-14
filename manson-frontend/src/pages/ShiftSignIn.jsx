// src/pages/ShiftSignIn.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Clock, LogIn, LogOut, PlayCircle, MapPin } from 'lucide-react';

const ShiftSignIn = () => {
  const { user } = useContext(AuthContext);

  const [isSignedIn, setIsSignedIn] = useState(false);
  const [signInTime, setSignInTime] = useState(null);
  const [shiftInitiated, setShiftInitiated] = useState(false);
  const [location, setLocation] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);

  const role = user?.role?.toLowerCase().replace(/\s+/g, ' ') || '';
  const currentShiftType = "Morning"; // Simplified for testing

  const canInitiate = user?.role?.toLowerCase() === 'general_manager' || 
                      user?.role?.toLowerCase() === 'hr';

  // Reset initiation status on load (for testing)
  useEffect(() => {
    localStorage.removeItem(`shift-initiated-${role}-morning`);
    localStorage.removeItem(`shift-initiated-${role}-evening`);
    setShiftInitiated(false);
  }, [role]);

  const handleInitiateShift = () => {
    setShiftInitiated(true);
    alert(`✅ ${currentShiftType.toUpperCase()} SHIFT INITIATED by ${user?.role}`);
  };

  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject();
      setGettingLocation(true);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            latitude: pos.coords.latitude.toFixed(5),
            longitude: pos.coords.longitude.toFixed(5),
          });
          setGettingLocation(false);
          resolve();
        },
        () => {
          setGettingLocation(false);
          reject();
        },
        { enableHighAccuracy: true }
      );
    });
  };

  const handleSignIn = async () => {
    try {
      await getCurrentPosition();
      setIsSignedIn(true);
      setSignInTime(new Date());
      alert(`✅ Signed IN successfully at ${new Date().toLocaleTimeString()}`);
    } catch {
      alert("Please allow location access");
    }
  };

  const handleSignOut = () => {
    setIsSignedIn(false);
    setSignInTime(null);
    alert("✅ Signed OUT");
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-2xl p-5 text-center">
        <p className="text-xs text-gray-500">CURRENT TIME</p>
        <p className="text-4xl font-mono font-bold text-white">
          {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>

      <div className="text-center text-amber-400 font-medium">
        {shiftInitiated 
          ? "Shift has been initiated — Ready to sign in" 
          : "Click below to start the shift"}
      </div>

      {/* INITIATE BUTTON - This should appear for GM and HR */}
      {canInitiate && !shiftInitiated && (
        <button
          onClick={handleInitiateShift}
          className="w-full py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-2xl flex items-center justify-center gap-3 text-lg shadow-lg"
        >
          <PlayCircle size={28} />
          INITIATE {currentShiftType.toUpperCase()} SHIFT
        </button>
      )}

      {/* SIGN IN BUTTON */}
      {shiftInitiated && !isSignedIn && (
        <button
          onClick={handleSignIn}
          disabled={gettingLocation}
          className="w-full py-5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-semibold rounded-2xl flex items-center justify-center gap-3"
        >
          {gettingLocation ? "Getting Location..." : (
            <>
              <MapPin size={24} />
              SIGN IN SHIFT
            </>
          )}
        </button>
      )}

      {/* SIGN OUT BUTTON */}
      {isSignedIn && (
        <button
          onClick={handleSignOut}
          className="w-full py-5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-2xl"
        >
          SIGN OUT SHIFT
        </button>
      )}

      {isSignedIn && location && (
        <div className="bg-gray-900 border border-emerald-700 rounded-2xl p-4 text-center">
          Signed in at {signInTime?.toLocaleTimeString()}<br />
          Location: {location.latitude}, {location.longitude}
        </div>
      )}

      <p className="text-xs text-gray-500 text-center">
        Testing Mode • Initiate button forced visible
      </p>
    </div>
  );
};

export default ShiftSignIn;