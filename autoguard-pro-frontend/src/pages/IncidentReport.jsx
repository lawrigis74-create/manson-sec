import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AlertTriangle, Send } from 'lucide-react';

const IncidentReport = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    incident_type: 'Suspicious Activity',
    description: '',
    latitude: null,
    longitude: null
  });
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const incidentTypes = [
    'Intrusion / Break-in',
    'Theft',
    'Medical Emergency',
    'Fire / Smoke',
    'Suspicious Activity',
    'Equipment Failure',
    'Fight / Disturbance',
    'Other'
  ];

  const getLocation = () => {
    navigator.geolocation.getCurrentPosition(pos => {
      setForm(prev => ({
        ...prev,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude
      }));
    });
  };

  const submitIncident = async () => {
    if (!form.description) return alert("Please add description");
    setLoading(true);
    try {
      await axios.post('http://localhost:5000/api/incident', form, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatus('✅ Incident reported! Control Room has been alerted.');
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (err) {
      setStatus('❌ Failed to report');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-gray-900 rounded-3xl p-8">
        <div className="flex items-center gap-4 mb-8">
          <AlertTriangle className="w-12 h-12 text-red-500" />
          <div>
            <h1 className="text-4xl font-bold">Report Incident</h1>
            <p className="text-red-400">Real-time alert to Control Room</p>
          </div>
        </div>

        <select
          value={form.incident_type}
          onChange={e => setForm({ ...form, incident_type: e.target.value })}
          className="w-full bg-gray-800 p-4 rounded-2xl mb-6 text-white"
        >
          {incidentTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <textarea
          value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
          placeholder="Describe what happened (time, people involved, actions taken...)"
          className="w-full bg-gray-800 border border-gray-700 rounded-2xl p-5 h-40 mb-6"
        />

        <button
          onClick={getLocation}
          className="w-full bg-blue-600 hover:bg-blue-700 py-4 rounded-2xl mb-6 flex items-center justify-center gap-3"
        >
          📍 Capture Current GPS Location
        </button>

        {form.latitude && (
          <div className="bg-gray-800 p-4 rounded-xl text-sm mb-6">
            📍 {form.latitude.toFixed(6)}, {form.longitude.toFixed(6)}
          </div>
        )}

        <button
          onClick={submitIncident}
          disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 py-6 rounded-3xl font-bold text-2xl flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {loading ? 'Sending Alert...' : 'SEND INCIDENT ALERT'}
          <Send className="w-8 h-8" />
        </button>

        {status && <div className="mt-6 text-center text-lg font-medium">{status}</div>}
      </div>
    </div>
  );
};

export default IncidentReport;