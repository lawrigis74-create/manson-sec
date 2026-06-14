


import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import axios from 'axios';
import { LogOut, FileText, Star, Users } from 'lucide-react';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const ClientPortal = () => {
  const { user, token, logout } = useContext(AuthContext);
  const [data, setData] = useState([]);
  const [guards, setGuards] = useState([]);
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    axios.get('http://localhost:5000/api/client-dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => setData(res.data));

    // Live guards (reuse same endpoint as control room)
    axios.get('http://localhost:5000/api/live-guards')
      .then(res => setGuards(res.data.filter(g => g.site_id === 1))); // demo site 1
  }, [token]);

  const submitFeedback = async () => {
    await axios.post('http://localhost:5000/api/feedback', { rating, comments }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    setStatus('✅ Thank you! Your feedback has been recorded.');
    setComments('');
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="w-80 bg-gray-900 p-8 border-r border-gray-800">
          <div className="flex justify-between items-center mb-12">
            <h1 className="text-3xl font-bold">Client Portal</h1>
            <button onClick={logout} className="text-red-500"><LogOut /></button>
          </div>

          <div className="space-y-8">
            <div>
              <div className="text-sm text-gray-400">WELCOME</div>
              <div className="text-2xl font-semibold">{user.full_name}</div>
            </div>

            <div className="bg-gray-800 p-6 rounded-2xl">
              <div className="flex items-center gap-3 text-green-400 mb-4">
                <Users className="w-5 h-5" /> LIVE DEPLOYMENT
              </div>
              <div className="text-5xl font-bold">{guards.length}</div>
              <div className="text-gray-400">Guards on site right now</div>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-blue-600 rounded-2xl font-medium"
            >
              Refresh Live Map
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-10 overflow-auto">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-4xl font-bold mb-10">Your Security Dashboard</h2>

            {/* LIVE MAP */}
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-4 text-xl font-semibold">
                <div className="text-green-400">📍</div> Real-Time Site Monitoring
              </div>
              <MapContainer center={[-1.2921, 36.8219]} zoom={15} className="h-96 rounded-3xl">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {guards.map(g => (
                  <Marker key={g.user_id} position={[g.latitude, g.longitude]}>
                    <Popup><strong>{g.full_name}</strong><br />ON DUTY</Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>

            {/* Invoices */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-gray-900 rounded-3xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <FileText className="w-7 h-7" />
                  <h3 className="text-2xl font-bold">Recent Invoices</h3>
                </div>
                {data.length > 0 ? (
                  data.map((inv, i) => (
                    <div key={i} className="flex justify-between py-4 border-t border-gray-800">
                      <div>
                        <div className="font-medium">Invoice #{inv.invoice_id}</div>
                        <div className="text-sm text-gray-400">{inv.issue_date}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg">KSh {inv.amount?.toLocaleString()}</div>
                        <div className={`text-xs px-4 py-1 rounded-full inline-block ${inv.status === 'Pending' ? 'bg-yellow-900 text-yellow-300' : 'bg-green-900 text-green-300'}`}>
                          {inv.status}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400">No invoices yet</p>
                )}
              </div>

              {/* Feedback */}
              <div className="bg-gray-900 rounded-3xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <Star className="w-7 h-7 text-yellow-400" />
                  <h3 className="text-2xl font-bold">How was our service?</h3>
                </div>

                <div className="flex gap-4 justify-center my-8">
                  {[1,2,3,4,5].map(n => (
                    <button
                      key={n}
                      onClick={() => setRating(n)}
                      className={`text-5xl transition ${rating >= n ? 'text-yellow-400' : 'text-gray-600'}`}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <textarea
                  value={comments}
                  onChange={e => setComments(e.target.value)}
                  placeholder="Any comments or suggestions..."
                  className="w-full bg-gray-800 rounded-2xl p-5 h-32 mb-6"
                />

                <button
                  onClick={submitFeedback}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 py-5 rounded-2xl font-bold text-lg"
                >
                  Submit Feedback
                </button>

                {status && <div className="mt-6 text-center text-green-400">{status}</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientPortal;