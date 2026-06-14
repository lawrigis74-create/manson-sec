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

  // ====================== API CONFIG ======================
  let API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';
  API_BASE = API_BASE.replace(/\/+$/, '');

  if (API_BASE.endsWith('/api')) {
    API_BASE = API_BASE.slice(0, -4);
  }

  const API_URL = `${API_BASE}/api`;

  // ====================== FETCH INCIDENTS ======================
  const fetchIncidents = async () => {
    if (!token) return;

    try {
      const url = canViewAll 
        ? `${API_URL}/incidents` 
        : `${API_URL}/incidents/my`;

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = response.data?.data || response.data || [];
      setIncidents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch incidents:", err);
      setIncidents([]);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [token]);

  // ====================== HANDLERS ======================
  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files).slice(0, 5 - images.length);
    if (files.length === 0) return;

    setImages(prev => [...prev, ...files]);
    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPreviewUrls(prev => [...prev, ...newPreviews]);
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(previewUrls[index]);
    setImages(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!formData.title.trim() || !formData.description.trim() || !formData.location.trim()) {
      setError("Title, Description, and Location are required.");
      return;
    }

    setLoading(true);

    try {
      const formPayload = new FormData();
      formPayload.append('title', formData.title.trim());
      formPayload.append('description', formData.description.trim());
      formPayload.append('incident_type', formData.incidentType);
      formPayload.append('location', formData.location.trim());
      formPayload.append('incident_date', formData.incidentDate);

      images.forEach(image => formPayload.append('photos', image));

      await axios.post(`${API_URL}/incidents`, formPayload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess(true);
      fetchIncidents();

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

    } catch (err) {
      console.error('Submit error:', err);
      const msg = err.response?.data?.message || err.message || "Failed to report incident.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="p-3 bg-white rounded-2xl shadow-sm">
            <AlertTriangle className="w-9 h-9 text-red-600" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-green-800">Incident Reporting</h1>
            <p className="text-green-600">Report security incidents quickly and efficiently</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Report Form */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <h2 className="mb-8 text-2xl font-semibold text-green-800">Report New Incident</h2>

              {success && (
                <div className="p-5 mb-6 text-green-700 bg-green-50 border border-green-200 rounded-2xl">
                  ✅ Incident reported successfully. Management has been notified.
                </div>
              )}

              {error && (
                <div className="p-5 mb-6 text-red-700 bg-red-50 border border-red-200 rounded-2xl">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">Incident Title <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:border-green-300 focus:ring-1 focus:ring-green-200 outline-none"
                    placeholder="e.g. Unauthorized entry at Gate A"
                  />
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Incident Type</label>
                    <select
                      name="incidentType"
                      value={formData.incidentType}
                      onChange={handleChange}
                      className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:border-green-300 focus:ring-1 focus:ring-green-200 outline-none"
                    >
                      <option value="security">Security Breach</option>
                      <option value="theft">Theft / Loss</option>
                      <option value="accident">Accident / Injury</option>
                      <option value="suspicious">Suspicious Activity</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Incident Date</label>
                    <input
                      type="date"
                      name="incidentDate"
                      value={formData.incidentDate}
                      onChange={handleChange}
                      className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:border-green-300 focus:ring-1 focus:ring-green-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">Location <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                    className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:border-green-300 focus:ring-1 focus:ring-green-200 outline-none"
                    placeholder="e.g. Main Gate, Site A, Warehouse"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">Description <span className="text-red-500">*</span></label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows={6}
                    className="w-full px-5 py-4 bg-white border border-gray-200 resize-y rounded-2xl focus:border-green-300 focus:ring-1 focus:ring-green-200 outline-none"
                    placeholder="Provide a detailed description of what happened..."
                  />
                </div>

                {/* Photo Upload */}
                <div>
                  <label className="block mb-3 text-sm font-medium text-green-700">Attach Photos (Max 5)</label>
                  <div className="p-10 text-center border-2 border-dashed border-gray-200 rounded-3xl hover:border-green-300 transition">
                    <Camera className="mx-auto mb-4 text-green-600" size={48} />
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
                      className="inline-block px-8 py-3 bg-green-700 text-white rounded-2xl cursor-pointer hover:bg-green-800 transition"
                    >
                      Choose Images
                    </label>
                    <p className="mt-2 text-sm text-gray-500">JPG, PNG up to 5 images</p>
                  </div>

                  {previewUrls.length > 0 && (
                    <div className="grid grid-cols-2 gap-4 mt-6 sm:grid-cols-3">
                      {previewUrls.map((url, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={url}
                            alt={`preview-${index}`}
                            className="object-cover w-full h-40 rounded-2xl border border-gray-100"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition"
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
                  className="w-full py-5 text-lg font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-gray-400 rounded-2xl flex items-center justify-center gap-3 transition"
                >
                  {loading ? <Clock className="animate-spin" size={24} /> : <Upload size={24} />}
                  {loading ? "Submitting Report..." : "Submit Incident Report"}
                </button>
              </form>
            </div>
          </div>

          {/* Reported Incidents Sidebar */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 h-full">
              <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-800">
                <Eye className="text-green-700" /> 
                {canViewAll ? "All Reported Incidents" : "My Reported Incidents"}
              </h2>

              {incidents.length === 0 ? (
                <div className="py-20 text-center">
                  <AlertTriangle className="mx-auto mb-4 text-gray-300" size={48} />
                  <p className="text-gray-500">No incidents reported yet.</p>
                </div>
              ) : (
                <div className="space-y-5 max-h-[680px] overflow-y-auto pr-2 custom-scrollbar">
                  {incidents.map((incident) => (
                    <div key={incident.id} className="p-6 border border-gray-100 bg-gray-50 rounded-2xl hover:shadow-sm transition">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="font-semibold text-green-800 pr-4">{incident.title}</h3>
                        <span className="px-4 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-2xl whitespace-nowrap">
                          {incident.incidentType || incident.incident_type}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-3 mb-4">
                        {incident.description}
                      </p>
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500">
                        <span>📍 {incident.location}</span>
                        <span>📅 {new Date(incident.incidentDate || incident.created_at).toLocaleDateString('en-GB')}</span>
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