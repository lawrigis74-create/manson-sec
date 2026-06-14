// src/pages/ControlRoom.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';   // ← Fixed import
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import socket from './socket';
import { LogOut, Users, AlertTriangle } from 'lucide-react';
import L from 'leaflet';

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const ControlRoom = () => {
  const { user, logout } = useAuth();   // ← Now using the custom hook instead of useContext

  const [guards, setGuards] = useState([]);
  const [incidents, setIncidents] = useState([]);

  // Allowed roles for Control Room access
  const allowedRoles = ['Supervisor', 'General_Manager', 'Director', 'Accountant'];

  // Access Control
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="mb-4 text-6xl">🚫</div>
          <div className="mb-2 text-3xl font-bold">Access Denied</div>
          <p className="text-gray-400">Control Room is only accessible to Supervisors and above.</p>
        </div>
      </div>
    );
  }

  // ==================== SOCKET CONNECTION & LISTENERS ====================
  useEffect(() => {
    socket.connect();

    // New Incident Listener
    socket.on('new-incident', (newInc) => {
      setIncidents((prev) => [newInc, ...prev].slice(0, 5));
    });

    // Guard Location Update Listener
    socket.on('guard-updated', (updatedGuard) => {
      setGuards((prev) => {
        const existsIndex = prev.findIndex((g) => g.staff_id === updatedGuard.staff_id || 
                                                  g.staff_id === updatedGuard.user_id); // support both keys

        if (existsIndex !== -1) {
          const updatedList = [...prev];
          updatedList[existsIndex] = { 
            ...updatedList[existsIndex], 
            ...updatedGuard 
          };
          return updatedList;
        }

        return [...prev, updatedGuard];
      });
    });

    // Cleanup
    return () => {
      socket.off('new-incident');
      socket.off('guard-updated');
      socket.disconnect();
    };
  }, []);

  // Load initial guards data
  useEffect(() => {
    fetch('http://localhost:5001/api/live-guards')
      .then((res) => res.json())
      .then((data) => setGuards(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Failed to load guards:', err));
  }, []);

  // Simulate guard movement (for testing)
  const simulateMovement = () => {
    const testData = {
      staff_id: 999,
      full_name: "Test Guard (Demo)",
      latitude: -1.2921 + (Math.random() * 0.01),
      longitude: 36.8219 + (Math.random() * 0.01),
      clock_time: new Date().toISOString(),
      client_name: "Demo Site"
    };

    socket.emit('guard-movement', testData);
    console.log("📍 Simulated guard movement sent");
  };

  return (
    <div className="min-h-screen text-white bg-gray-950">
      <div className="flex h-screen">
        
        {/* Sidebar */}
        <div className="p-6 overflow-auto bg-gray-900 border-r border-gray-800 w-96">
          <div className="flex items-center justify-between mb-8">
            <h1 className="flex items-center gap-3 text-3xl font-bold">
              <Users className="w-8 h-8 text-green-500" />
              Control Room
            </h1>
            <button 
              onClick={logout}
              className="p-2 text-red-500 transition-colors hover:text-red-400"
            >
              <LogOut size={28} />
            </button>
          </div>

          {/* Test Button */}
          <button
            onClick={simulateMovement}
            className="w-full py-4 mb-8 font-medium transition-all bg-green-600 hover:bg-green-700 rounded-xl active:scale-95"
          >
            Simulate Guard Movement (Test)
          </button>

          {/* Live Incidents */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3 text-red-400">
              <AlertTriangle className="w-5 h-5" />
              LIVE INCIDENTS
            </div>
            <div className="pr-2 space-y-3 overflow-auto max-h-80">
              {incidents.length === 0 ? (
                <p className="text-sm italic text-gray-500">No incidents reported yet...</p>
              ) : (
                incidents.map((inc, i) => (
                  <div key={i} className="p-4 border border-red-800 bg-red-950/50 rounded-xl">
                    <div className="font-semibold text-red-300">{inc.type}</div>
                    <div className="mt-1 text-xs text-gray-400">
                      {inc.reported_by} • {new Date(inc.time).toLocaleTimeString()}
                    </div>
                    <div className="mt-2 text-sm">{inc.description}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live Guards List */}
          <div>
            <h3 className="mb-3 text-lg font-semibold text-green-400">
              Live Guards ({guards.length})
            </h3>
            <div className="space-y-3">
              {guards.length === 0 ? (
                <p className="text-sm text-gray-500">No guards online...</p>
              ) : (
                guards.map((guard) => (
                  <div
                    key={guard.staff_id || guard.user_id}
                    className="p-4 text-sm transition-colors bg-gray-800 rounded-xl hover:bg-gray-700"
                  >
                    <div className="font-medium">{guard.full_name}</div>
                    <div className="mt-1 text-xs text-gray-400">
                      {guard.client_name || 'Unknown Site'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Map Area */}
        <div className="relative flex-1">
          <MapContainer
            center={[-1.2921, 36.8219]}
            zoom={13}
            className="w-full h-full"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />

            {guards.map((guard) =>
              guard.latitude && guard.longitude ? (
                <Marker
                  key={guard.staff_id || guard.user_id}
                  position={[guard.latitude, guard.longitude]}
                >
                  <Popup>
                    <strong>{guard.full_name}</strong><br />
                    Site: {guard.client_name || 'Unknown'}<br />
                    Last Seen: {new Date(guard.clock_time).toLocaleString()}
                  </Popup>
                </Marker>
              ) : null
            )}
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default ControlRoom;