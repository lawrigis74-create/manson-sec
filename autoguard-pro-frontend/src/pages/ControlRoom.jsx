// src/pages/ControlRoom.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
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
  const { user, logout } = useContext(AuthContext);

  const [guards, setGuards] = useState([]);
  const [incidents, setIncidents] = useState([]);

  // Allowed roles
  const allowedRoles = ['Supervisor', 'General_Manager', 'Director', 'Accountant'];

  // Access Control
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <div className="text-center">
          <div className="text-6xl mb-4">🚫</div>
          <div className="text-3xl font-bold mb-2">Access Denied</div>
          <p className="text-gray-400">Control Room is only accessible to Supervisors and above.</p>
        </div>
      </div>
    );
  }

  // ==================== SOCKET CONNECTION & LISTENERS ====================
  useEffect(() => {
    // Connect socket when entering Control Room
    socket.connect();

    // New Incident Listener
    socket.on('new-incident', (newInc) => {
      setIncidents((prev) => [newInc, ...prev].slice(0, 5));
    });

    // Guard Location Update Listener
    socket.on('guard-updated', (updatedGuard) => {
      setGuards((prev) => {
        const existsIndex = prev.findIndex((g) => g.user_id === updatedGuard.user_id);

        if (existsIndex !== -1) {
          const updatedList = [...prev];
          updatedList[existsIndex] = { ...updatedList[existsIndex], ...updatedGuard };
          return updatedList;
        }

        return [...prev, updatedGuard];
      });
    });

    // Cleanup when leaving the page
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
      .then((data) => setGuards(data))
      .catch((err) => console.error('Failed to load guards:', err));
  }, []);

  // Simulate guard movement (for testing)
  const simulateMovement = () => {
    const testData = {
      user_id: 999,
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
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="flex h-screen">
        
        {/* Sidebar */}
        <div className="w-96 bg-gray-900 p-6 overflow-auto border-r border-gray-800">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Users className="w-8 h-8 text-green-500" />
              Control Room
            </h1>
            <button 
              onClick={logout}
              className="text-red-500 hover:text-red-400 transition-colors p-2"
            >
              <LogOut size={28} />
            </button>
          </div>

          {/* Test Button */}
          <button
            onClick={simulateMovement}
            className="w-full bg-green-600 hover:bg-green-700 py-4 rounded-xl mb-8 font-medium transition-all active:scale-95"
          >
            Simulate Guard Movement (Test)
          </button>

          {/* Live Incidents */}
          <div className="mb-8">
            <div className="flex items-center gap-2 text-red-400 mb-3">
              <AlertTriangle className="w-5 h-5" />
              LIVE INCIDENTS
            </div>
            <div className="space-y-3 max-h-80 overflow-auto pr-2">
              {incidents.length === 0 ? (
                <p className="text-gray-500 text-sm italic">No incidents reported yet...</p>
              ) : (
                incidents.map((inc, i) => (
                  <div key={i} className="bg-red-950/50 p-4 rounded-xl border border-red-800">
                    <div className="font-semibold text-red-300">{inc.type}</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {inc.reported_by} • {new Date(inc.time).toLocaleTimeString()}
                    </div>
                    <div className="text-sm mt-2">{inc.description}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live Guards List */}
          <div>
            <h3 className="text-lg font-semibold text-green-400 mb-3">
              Live Guards ({guards.length})
            </h3>
            <div className="space-y-3">
              {guards.length === 0 ? (
                <p className="text-gray-500 text-sm">No guards online...</p>
              ) : (
                guards.map((guard) => (
                  <div
                    key={guard.user_id}
                    className="bg-gray-800 p-4 rounded-xl text-sm hover:bg-gray-700 transition-colors"
                  >
                    <div className="font-medium">{guard.full_name}</div>
                    <div className="text-gray-400 text-xs mt-1">
                      {guard.client_name || 'Unknown Site'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative">
          <MapContainer
            center={[-1.2921, 36.8219]}
            zoom={13}
            className="h-full w-full"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />

            {guards.map((guard) =>
              guard.latitude && guard.longitude ? (
                <Marker
                  key={guard.user_id}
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