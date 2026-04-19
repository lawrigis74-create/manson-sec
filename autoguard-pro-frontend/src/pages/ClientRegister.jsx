// src/pages/ClientRegister.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UserPlus, Loader2, AlertCircle, Building2, Printer, MapPin, Search 
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import endpoints from '../config/api';

const ClientRegister = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    company_name: "",
    contact_name: "",
    email: "",
    phone: "",
    primary_phone: "",
    address: "",
    property_location: "",
    latitude: "",
    longitude: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [newClient, setNewClient] = useState(null);

  const allowedRoles = ['general_manager', 'director', 'admin'];

  if (!user || !allowedRoles.includes(user.role?.toLowerCase())) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-2xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-2xl font-bold">Access Denied</h2>
          <p className="text-gray-400">Only General Manager, Director or Admin can register new clients.</p>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-8 py-4 mt-6 font-bold text-white transition-colors bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const searchLocation = async () => {
    const query = formData.property_location?.trim();
    if (!query) return alert("Please enter a property location to search.");

    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=ke&limit=1`
      );
      const data = await res.json();

      if (data?.length > 0) {
        const result = data[0];
        setFormData(prev => ({
          ...prev,
          property_location: result.display_name,
          latitude: parseFloat(result.lat).toFixed(6),
          longitude: parseFloat(result.lon).toFixed(6),
        }));
      } else {
        alert("No location found in Kenya. Try a more specific name.");
      }
    } catch (err) {
      alert("Location search failed. Please check your internet connection.");
    } finally {
      setSearching(false);
    }
  };

  const getGPSLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation is not supported by your browser.");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData(prev => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
      },
      (err) => alert(`GPS Error: ${err.message}`)
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!formData.company_name?.trim()) return setError("Company Name is required");
    if (!formData.contact_name?.trim()) return setError("Contact Person is required");
    if (!formData.email?.trim()) return setError("Email Address is required");
    if (!formData.phone?.trim()) return setError("Phone Number is required");
    if (!formData.property_location?.trim()) return setError("Property Location is required");
    if (!formData.password) return setError("Password is required");
    if (formData.password !== formData.confirmPassword) return setError("Passwords do not match");
    if (formData.password.length < 6) return setError("Password must be at least 6 characters");

    setLoading(true);

    try {
      // Clean endpoint resolution using environment variable (Recommended)
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';
      const registerEndpoint = endpoints?.clients?.register || `${baseUrl}/clients/register`;

      console.log("🔗 Registering at endpoint:", registerEndpoint);

      const payload = {
        company_name: formData.company_name.trim(),
        contact_name: formData.contact_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        primary_phone: formData.primary_phone?.trim() || formData.phone.trim(),
        address: formData.address.trim() || null,
        property_location: formData.property_location.trim(),
        latitude: formData.latitude ? parseFloat(formData.latitude) : null,
        longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        password: formData.password,
        role: 'client',
        status: 'active',
      };

      const response = await axios.post(
        registerEndpoint, 
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("✅ Registration successful:", response.data);

      setNewClient(response.data);
      setSuccess(true);
      setFormData(prev => ({ ...prev, password: "", confirmPassword: "" }));

    } catch (err) {
      console.error("❌ Registration Error:", err);
      
      if (err.code === 'ERR_NETWORK' || err.message.includes('Network Error')) {
        setError("Cannot connect to server. Please make sure your backend is running on port 5001");
      } else {
        const errorMsg = err.response?.data?.message 
                      || err.response?.data?.error 
                      || err.message 
                      || "Failed to register client. Please try again.";
        setError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!newClient) return;

    const printContent = `
      <div style="font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; line-height: 1.6;">
        <h1 style="text-align:center; color:#0f766e;">MANSON SURVEILLANCE</h1>
        <h2 style="text-align:center;">Client Registration Confirmation</h2>
        <hr style="margin: 25px 0;">
        <p><strong>Site ID:</strong> ${newClient.site_id || newClient.id || 'N/A'}</p>
        <p><strong>Company Name:</strong> ${formData.company_name}</p>
        <p><strong>Contact Person:</strong> ${formData.contact_name}</p>
        <p><strong>Email:</strong> ${formData.email}</p>
        <p><strong>Phone:</strong> ${formData.phone}</p>
        <p><strong>Property Location:</strong> ${formData.property_location}</p>
        ${formData.latitude && formData.longitude ? `<p><strong>Coordinates:</strong> ${formData.latitude}, ${formData.longitude}</p>` : ''}
        <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-GB')}</p>
      </div>
    `;

    const win = window.open('', '_blank');
    win.document.write(printContent);
    win.document.close();
    setTimeout(() => win.print(), 600);
  };

  return (
    <div className="min-h-screen px-4 py-12 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="max-w-5xl mx-auto">
        <div className="mb-12 text-center">
          <Building2 className="w-16 h-16 mx-auto mb-4 text-emerald-400" />
          <h1 className="text-4xl font-bold">New Client Registration</h1>
          <p className="mt-2 text-gray-400">MANSON SURVEILLANCE SECURITY SYSTEM</p>
        </div>

        {error && (
          <div className="flex items-start gap-3 p-6 mb-8 text-red-200 border border-red-700 bg-red-900/70 rounded-2xl">
            <AlertCircle className="w-6 h-6 mt-0.5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && newClient && (
          <div className="p-8 mb-10 text-center border bg-emerald-900/70 border-emerald-700 rounded-3xl">
            <h2 className="mb-6 text-3xl font-bold text-emerald-300">✅ Client Registered Successfully!</h2>
            <p className="mb-8 text-2xl">Site ID: <strong>{newClient.site_id || newClient.id}</strong></p>
            
            <div className="flex flex-wrap justify-center gap-6">
              <button 
                onClick={handlePrint} 
                className="flex items-center gap-3 px-10 py-5 text-lg font-semibold transition-colors bg-blue-600 hover:bg-blue-700 rounded-2xl"
              >
                <Printer size={28} /> Print Details
              </button>
              <button 
                onClick={() => navigate('/clients')} 
                className="flex items-center gap-3 px-10 py-5 text-lg font-semibold transition-colors bg-gray-700 hover:bg-gray-600 rounded-2xl"
              >
                View All Clients
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* Basic Information */}
          <section className="p-8 border border-gray-700 bg-gray-900/60 rounded-2xl">
            <h2 className="mb-6 text-2xl font-bold text-emerald-400">Basic Information</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Company Name *</label>
                <input 
                  type="text" 
                  name="company_name" 
                  value={formData.company_name} 
                  onChange={handleChange} 
                  required 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500 focus:outline-none" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Contact Person *</label>
                <input 
                  type="text" 
                  name="contact_name" 
                  value={formData.contact_name} 
                  onChange={handleChange} 
                  required 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Email Address *</label>
                <input 
                  type="email" 
                  name="email" 
                  value={formData.email} 
                  onChange={handleChange} 
                  required 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Phone Number (Primary) *</label>
                <input 
                  type="tel" 
                  name="phone" 
                  value={formData.phone} 
                  onChange={handleChange} 
                  required 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Alternative Phone (Optional)</label>
                <input 
                  type="tel" 
                  name="primary_phone" 
                  value={formData.primary_phone} 
                  onChange={handleChange} 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
              <div className="md:col-span-2">
                <label className="block mb-2 text-sm font-medium text-gray-300">Full Address (Optional)</label>
                <textarea 
                  name="address" 
                  value={formData.address} 
                  onChange={handleChange} 
                  rows={3} 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
            </div>
          </section>

          {/* Account Credentials */}
          <section className="p-8 border border-gray-700 bg-gray-900/60 rounded-2xl">
            <h2 className="mb-6 text-2xl font-bold text-emerald-400">Account Credentials</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Password *</label>
                <input 
                  type="password" 
                  name="password" 
                  value={formData.password} 
                  onChange={handleChange} 
                  required 
                  placeholder="Minimum 6 characters" 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Confirm Password *</label>
                <input 
                  type="password" 
                  name="confirmPassword" 
                  value={formData.confirmPassword} 
                  onChange={handleChange} 
                  required 
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                />
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-500">Client will use this email + password to log in.</p>
          </section>

          {/* Property & Location */}
          <section className="p-8 border border-gray-700 bg-gray-900/60 rounded-2xl">
            <h2 className="mb-6 text-2xl font-bold text-emerald-400">Property & Location</h2>
            <div className="space-y-6">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Property Location *</label>
                <div className="flex gap-3">
                  <input 
                    type="text" 
                    name="property_location" 
                    value={formData.property_location} 
                    onChange={handleChange} 
                    required 
                    placeholder="e.g. Kenyatta University, Thika Road..." 
                    className="flex-1 p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" 
                  />
                  <button 
                    type="button" 
                    onClick={searchLocation} 
                    disabled={searching}
                    className="px-8 py-4 transition-colors bg-emerald-600 hover:bg-emerald-700 rounded-xl disabled:bg-gray-600"
                  >
                    {searching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search size={20} />}
                  </button>
                </div>
              </div>

              <button 
                type="button" 
                onClick={getGPSLocation}
                className="flex items-center gap-2 transition-colors text-emerald-400 hover:text-emerald-300"
              >
                <MapPin size={18} /> Use My Current GPS Location
              </button>

              {(formData.latitude || formData.longitude) && (
                <div className="p-4 text-sm bg-gray-800 border border-gray-700 rounded-xl">
                  Coordinates: <strong>Lat:</strong> {formData.latitude} | <strong>Lng:</strong> {formData.longitude}
                </div>
              )}
            </div>
          </section>

          <div className="flex justify-center mt-12">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-4 px-16 py-6 text-2xl font-bold text-white transition-all bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl hover:brightness-110 disabled:opacity-70"
            >
              {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <UserPlus className="w-8 h-8" />}
              {loading ? "Registering Client..." : "Register New Client"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientRegister;