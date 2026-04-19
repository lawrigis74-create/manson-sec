// src/pages/Incident.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  AlertTriangle, Upload, Camera, Clock, Eye, X 
} from 'lucide-react';
import axios from 'axios';

const Incident = () => {
  const { user, token } = useAuth();
  const role = user?.role?.toLowerCase() || '';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    incidentType: 'security',
    location: '',
    incidentDate: new Date().toISOString().split('T')[0],
  });

  const [images, setImages] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [incidents, setIncidents] = useState([]);

  const canViewAll = ['director', 'admin', 'general_manager', 'operational_manager'].includes(role);

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages(prev => [...prev, ...files]);

    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPreviewUrls(prev => [...prev, ...newPreviews]);
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(previewUrls[index]);
    setImages(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };
//const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

// Fetch incidents
const fetchIncidents = async () => {
  if (!token) return;

  try {
    const url = canViewAll 
      ? `${API_BASE}/api/incidents`      // ← single /api
      : `${API_BASE}/api/incidents/my`;

    const response = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` }
    });

    setIncidents(Array.isArray(response.data) ? response.data : []);
  } catch (err) {
    console.error("Failed to fetch incidents:", err.response?.data || err.message);
    setIncidents([]);
  }
};

// Submit incident
const handleSubmit = async (e) => {
  e.preventDefault();
  setError('');
  setSuccess(false);

  if (!formData.title.trim() || !formData.description.trim() || !formData.location.trim()) {
    setError("Title, Description, and Location are required");
    return;
  }

  setLoading(true);

  try {
    const formPayload = new FormData();
    formPayload.append('title', formData.title.trim());
    formPayload.append('description', formData.description.trim());
    formPayload.append('incidentType', formData.incidentType);
    formPayload.append('location', formData.location.trim());
    formPayload.append('incidentDate', formData.incidentDate);

    images.forEach(image => formPayload.append('images', image));

    const response = await axios.post(`${API_BASE}/api/incidents`, formPayload, {
      headers: { Authorization: `Bearer ${token}` }
    });

    setSuccess(true);

    // Reset form
    setFormData({
      title: '',
      description: '',
      incidentType: 'security',
      location: '',
      incidentDate: new Date().toISOString().split('T')[0],
    });
    setImages([]);
    setPreviewUrls([]);

    fetchIncidents();

  } catch (err) {
    console.error('Submit incident error:', err);
    const msg = err.response?.data?.message 
             || err.response?.data?.error 
             || err.message 
             || "Failed to report incident. Please try again.";
    setError(msg);
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen p-6 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <AlertTriangle className="w-10 h-10 text-red-500" />
          <div>
            <h1 className="text-4xl font-bold">Incident Reporting</h1>
            <p className="text-gray-400">Report security incidents • Photos allowed</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Report Form */}
          <div className="lg:col-span-3">
            <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
              <h2 className="mb-6 text-2xl font-semibold">Report New Incident</h2>

              {success && (
                <div className="p-4 mb-6 text-green-300 border border-green-700 bg-green-900/50 rounded-2xl">
                  ✅ Incident reported successfully. Management has been notified.
                </div>
              )}

              {error && (
                <div className="p-4 mb-6 text-red-300 border border-red-700 bg-red-900/50 rounded-2xl">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block mb-2 text-sm font-medium text-gray-300">Incident Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-red-500 focus:outline-none"
                    placeholder="e.g. Unauthorized entry at Gate A"
                  />
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Incident Type</label>
                    <select
                      name="incidentType"
                      value={formData.incidentType}
                      onChange={handleChange}
                      className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-red-500 focus:outline-none"
                    >
                      <option value="security">Security Breach</option>
                      <option value="theft">Theft / Loss</option>
                      <option value="accident">Accident / Injury</option>
                      <option value="suspicious">Suspicious Activity</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Incident Date</label>
                    <input
                      type="date"
                      name="incidentDate"
                      value={formData.incidentDate}
                      onChange={handleChange}
                      className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium text-gray-300">Location *</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                    className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-red-500 focus:outline-none"
                    placeholder="e.g. Main Gate, Site A, Client Premises"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium text-gray-300">Description *</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows={6}
                    className="w-full p-4 bg-gray-800 border border-gray-700 resize-y rounded-2xl focus:border-red-500 focus:outline-none"
                    placeholder="Provide detailed description of what happened..."
                  />
                </div>

                {/* Image Upload */}
                <div>
                  <label className="block mb-3 text-sm font-medium text-gray-300">Attach Photos (Optional - max 5)</label>
                  <div className="p-8 text-center border-2 border-gray-700 border-dashed rounded-2xl">
                    <Camera className="mx-auto mb-4 text-gray-500" size={48} />
                    <p className="mb-2 text-gray-400">Click to upload images</p>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                      id="image-upload"
                    />
                    <label
                      htmlFor="image-upload"
                      className="inline-block px-6 py-3 transition bg-gray-800 cursor-pointer hover:bg-gray-700 rounded-xl"
                    >
                      Choose Images
                    </label>
                  </div>

                  {previewUrls.length > 0 && (
                    <div className="grid grid-cols-2 gap-4 mt-6 sm:grid-cols-3">
                      {previewUrls.map((url, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={url}
                            alt={`preview-${index}`}
                            className="object-cover w-full h-40 border border-gray-700 rounded-2xl"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute p-1 text-white bg-red-600 rounded-full opacity-0 top-2 right-2 group-hover:opacity-100"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center w-full gap-3 py-5 text-lg font-semibold text-white transition bg-red-600 hover:bg-red-700 disabled:bg-gray-600 rounded-2xl"
                >
                  {loading ? <Clock className="animate-spin" /> : <Upload />}
                  {loading ? "Submitting Incident..." : "Submit Incident Report"}
                </button>
              </form>
            </div>
          </div>

          {/* Incidents List */}
          <div className="lg:col-span-2">
            <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
              <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold">
                <Eye className="text-emerald-400" /> 
                {canViewAll ? "All Incidents" : "My Reported Incidents"}
              </h2>

              {incidents.length === 0 ? (
                <p className="py-12 text-center text-gray-500">No incidents reported yet.</p>
              ) : (
                <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2">
                  {incidents.map((incident) => (
                    <div key={incident.id} className="p-6 bg-gray-800 border border-gray-700 rounded-2xl">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="text-lg font-semibold">{incident.title}</h3>
                        <span className="px-3 py-1 text-xs text-red-300 bg-red-900 rounded-full">
                          {incident.incidentType || incident.incident_type}
                        </span>
                      </div>
                      <p className="mb-3 text-sm text-gray-400">{incident.description}</p>
                      <div className="flex gap-4 text-xs text-gray-500">
                        <span>{incident.location}</span>
                        <span>{new Date(incident.incidentDate || incident.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Incident;