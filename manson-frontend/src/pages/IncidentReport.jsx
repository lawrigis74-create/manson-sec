import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AlertTriangle, Camera, Send } from 'lucide-react';

const Incident = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    incident_type: 'Accident / Injury',
    date: new Date().toISOString().split('T')[0],
    location: '',
    description: '',
    latitude: null,
    longitude: null,
  });

  const [photos, setPhotos] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    const files = Array.from(e.target.files);
    if (photos.length + files.length > 5) {
      alert("Maximum 5 photos allowed");
      return;
    }
    setPhotos(prev => [...prev, ...files]);
  };

  const removePhoto = (index) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const getLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm(prev => ({
          ...prev,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }));
      },
      () => alert("Could not get location")
    );
  };

  const submitIncident = async () => {
    if (!form.title?.trim()) return alert("Incident Title is required");
    if (!form.description?.trim()) return alert("Description is required");
    if (!form.location?.trim()) return alert("Location is required");

    if (!token) return setStatus("❌ You are not logged in");

    setLoading(true);
    setStatus('');

    const formData = new FormData();
    formData.append('title', form.title);
    formData.append('incident_type', form.incident_type);
    formData.append('date', form.date);
    formData.append('location', form.location);
    formData.append('description', form.description);
    if (form.latitude) formData.append('latitude', form.latitude);
    if (form.longitude) formData.append('longitude', form.longitude);

    photos.forEach(photo => {
      formData.append('photos', photo);
    });

    try {
      const res = await axios.post(
        'http://localhost:5001/api/incidents',   // ← Fixed: No double /api
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      console.log('Success:', res.data);
      setStatus('✅ Incident reported successfully! Control Room alerted.');

      setTimeout(() => navigate('/dashboard'), 2500);

    } catch (err) {
      console.error('Full error:', err);
      if (err.response) {
        setStatus(`❌ Failed: ${err.response.data?.message || err.response.statusText}`);
      } else if (err.request) {
        setStatus('❌ Cannot reach server. Is the backend running on port 5001?');
      } else {
        setStatus(`❌ Error: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 text-white bg-gray-950">
      <div className="max-w-2xl p-8 mx-auto bg-gray-900 rounded-3xl">
        <div className="flex items-center gap-4 mb-8">
          <AlertTriangle className="w-12 h-12 text-red-500" />
          <div>
            <h1 className="text-4xl font-bold">Report New Incident</h1>
            <p className="text-red-400">Photos are allowed</p>
          </div>
        </div>

        {/* Error from backend */}
        {status && (
          <div className={`p-4 mb-6 rounded-2xl text-center text-lg font-medium ${
            status.includes('✅') ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
          }`}>
            {status}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block mb-2 font-medium">Incident Title *</label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              className="w-full p-4 bg-gray-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="e.g. Broken fence near gate"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block mb-2 font-medium">Incident Type</label>
              <select
                name="incident_type"
                value={form.incident_type}
                onChange={handleChange}
                className="w-full p-4 bg-gray-800 rounded-2xl"
              >
                <option value="Accident / Injury">Accident / Injury</option>
                <option value="Theft">Theft</option>
                <option value="Intrusion">Intrusion</option>
                <option value="Fire / Smoke">Fire / Smoke</option>
                <option value="Suspicious Activity">Suspicious Activity</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium">Incident Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                className="w-full p-4 bg-gray-800 rounded-2xl"
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium">Location *</label>
            <input
              type="text"
              name="location"
              value={form.location}
              onChange={handleChange}
              className="w-full p-4 bg-gray-800 rounded-2xl"
              placeholder="e.g. Main Gate, Block A"
            />
            <button
              onClick={getLocation}
              className="mt-3 text-sm text-blue-400 hover:text-blue-300"
            >
              📍 Use Current GPS Location
            </button>
          </div>

          <div>
            <label className="block mb-2 font-medium">Description *</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={5}
              className="w-full p-5 bg-gray-800 resize-y rounded-2xl"
              placeholder="Describe the incident in detail..."
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block mb-2 font-medium">Attach Photos (Max 5)</label>
            <div className="p-8 text-center border-2 border-gray-700 border-dashed rounded-2xl">
              <Camera className="w-12 h-12 mx-auto mb-3 text-gray-500" />
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
                id="photo-upload"
              />
              <label
                htmlFor="photo-upload"
                className="inline-block px-6 py-3 bg-gray-800 cursor-pointer hover:bg-gray-700 rounded-xl"
              >
                Choose Images
              </label>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mt-4">
                {photos.map((photo, index) => (
                  <div key={index} className="relative">
                    <img
                      src={URL.createObjectURL(photo)}
                      alt="preview"
                      className="object-cover w-full h-24 rounded-xl"
                    />
                    <button
                      onClick={() => removePhoto(index)}
                      className="absolute w-5 h-5 text-xs text-white bg-red-600 rounded-full top-1 right-1"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={submitIncident}
            disabled={loading}
            className="flex items-center justify-center w-full gap-3 py-6 text-xl font-bold bg-red-600 hover:bg-red-700 rounded-3xl disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Incident Report'}
            <Send className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Incident;