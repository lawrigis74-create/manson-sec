// src/pages/Client.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, Search, Eye, Edit2, Trash2, UserPlus, RefreshCw,
  Loader2, AlertCircle, Printer, MapPin, X 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { clientApi } from '../../config/api';

const Client = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('list');

  // Client List State
  const [clients, setClients] = useState([]);
  const [filteredClients, setFilteredClients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editLoading, setEditLoading] = useState(false);

  // Register State
  const [formData, setFormData] = useState({
    site_id: "",
    property_name: "",
    property_type: "",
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

  const [registerLoading, setRegisterLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [success, setSuccess] = useState(false);
  const [newClient, setNewClient] = useState(null);

  const isDirector = user?.role?.toLowerCase() === 'director';

  // ====================== FETCH CLIENTS ======================
  const fetchClients = async () => {
    try {
      setListLoading(true);
      setListError("");
      const clientsData = await clientApi.getAllClients(token);
      setClients(clientsData);
      setFilteredClients(clientsData);
    } catch (err) {
      console.error("Error fetching clients:", err);
      setListError(err.message || "Failed to load clients. Please try again.");
    } finally {
      setListLoading(false);
    }
  };

  // Search Filter
  useEffect(() => {
    const filtered = clients.filter(client =>
      client?.property_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.contact_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.property_location?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredClients(filtered);
  }, [searchTerm, clients]);

  // ====================== DELETE ======================
  const handleDelete = async (site_id) => {
    if (!isDirector) return alert("Only the Director can delete clients.");
    if (!window.confirm("Are you sure you want to permanently delete this client?")) return;

    try {
      await clientApi.deleteClient(site_id, token);
      alert("Client deleted successfully");
      fetchClients();
    } catch (err) {
      alert(err.message || "Failed to delete client");
    }
  };

  // ====================== EDIT ======================
  const openEditModal = (client) => {
    setEditingClient(client);
    setEditFormData({
      site_id: client.site_id || "",
      property_name: client.property_name || client.company_name || "",
      property_type: client.property_type || "",
      contact_name: client.contact_name || "",
      email: client.email || "",
      phone: client.phone || "",
      primary_phone: client.primary_phone || "",
      address: client.address || "",
      property_location: client.property_location || "",
      latitude: client.latitude || "",
      longitude: client.longitude || "",
      status: client.status || "active",
    });
    setIsEditModalOpen(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    alert("Changes saved successfully (Connect update API later)");
    setIsEditModalOpen(false);
    fetchClients();
    setEditLoading(false);
  };

  // ====================== REGISTER ======================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (registerError) setRegisterError("");
  };

  const searchLocation = async () => {
    const query = formData.property_location?.trim();
    if (!query) return alert("Please enter a property location.");
    setSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=ke&limit=1`);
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
        alert("No location found in Kenya.");
      }
    } catch (err) {
      alert("Location search failed.");
    } finally {
      setSearching(false);
    }
  };

  const getGPSLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation not supported.");
    navigator.geolocation.getCurrentPosition(
      (pos) => setFormData(prev => ({
        ...prev,
        latitude: pos.coords.latitude.toFixed(6),
        longitude: pos.coords.longitude.toFixed(6),
      })),
      (err) => alert(`GPS Error: ${err.message}`)
    );
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegisterError("");

    if (!formData.property_name || !formData.contact_name || !formData.email || 
        !formData.phone || !formData.property_location || !formData.password) {
      return setRegisterError("Please fill all required fields");
    }
    if (formData.password !== formData.confirmPassword) return setRegisterError("Passwords do not match");
    if (formData.password.length < 6) return setRegisterError("Password must be at least 6 characters");

    setRegisterLoading(true);

    try {
      const payload = {
        site_id: formData.site_id || null,
        property_name: formData.property_name.trim(),
        property_type: formData.property_type.trim(),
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

      const response = await clientApi.registerClient(payload, token);
      setNewClient(response);
      setSuccess(true);

      setFormData({
        site_id: "", property_name: "", property_type: "", contact_name: "", email: "",
        phone: "", primary_phone: "", address: "", property_location: "",
        latitude: "", longitude: "", password: "", confirmPassword: ""
      });

      fetchClients();
    } catch (err) {
      setRegisterError(err.message || "Failed to register client");
    } finally {
      setRegisterLoading(false);
    }
  };

  // ====================== PRINT CLIENT LIST (Director Only) ======================
  const handlePrintClientList = () => {
    if (!isDirector) {
      alert("Only the Director can print the client list.");
      return;
    }

    const printWindow = window.open('', '_blank');
    const printDate = new Date().toLocaleString('en-GB', { 
      day: '2-digit', month: 'short', year: 'numeric', 
      hour: '2-digit', minute: '2-digit' 
    });
    const printedBy = `${user?.first_name || ''} ${user?.surname || ''}`.trim() || user?.email || "Director";
    const staffId = user?.user_id || user?.id || "N/A";

    let tableRows = '';
    filteredClients.forEach(client => {
      tableRows += `
        <tr>
          <td>${client.site_id || '-'}</td>
          <td>${client.property_type || '-'}</td>
          <td>${client.contact_name || '-'}</td>
          <td>${client.phone || client.primary_phone || '-'}</td>
        </tr>`;
    });

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Client List - Manson Surveillance Systems</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
          .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #0f766e; }
          .logo { width: 90px; height: 90px; object-fit: contain; }
          .company-name { font-size: 28px; font-weight: bold; color: #0f766e; text-align: center; flex: 1; }
          table { width: 100%; border-collapse: collapse; margin: 25px 0; }
          th, td { border: 1px solid #999; padding: 12px; text-align: left; }
          th { background-color: #f0f9f6; font-weight: bold; }
          .footer { margin-top: 50px; text-align: center; font-size: 14px; color: #555; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="/logo.png" alt="Manson Logo" class="logo" onerror="this.style.display='none'">
          <div class="company-name">MANSON SURVEILLANCE SYSTEMS</div>
          <div style="text-align:right; font-size:14px;">
            <strong>Printed:</strong> ${printDate}<br>
            <strong>By:</strong> ${printedBy}<br>
            <strong>Staff ID:</strong> ${staffId}
          </div>
        </div>

        <h2 style="text-align:center; color:#0f766e; margin-bottom:20px;">CLIENT LIST REPORT</h2>

        <table>
          <thead>
            <tr>
              <th>Site ID</th>
              <th>Property Type</th>
              <th>Contact Person</th>
              <th>Phone Number</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>

        <div class="footer">
          Manson Surveillance Systems • Confidential • Page 1 of 1
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 600);
  };


  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'list') fetchClients();
    if (tab === 'register') {
      setSuccess(false);
      setNewClient(null);
      setRegisterError("");
    }
  };

  useEffect(() => {
    if (activeTab === 'list') fetchClients();
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-2xl shadow-sm">
              <Building2 className="w-9 h-9 text-green-700" />
            </div>
            <div>
              <h1 className="text-4xl font-bold">Clients Management</h1>
              <p className="text-green-600">Manage all registered clients and properties</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex bg-white rounded-3xl p-1 shadow-sm border border-gray-100">
            <button
              onClick={() => switchTab('list')}
              className={`px-8 py-3 rounded-2xl font-medium transition-all ${activeTab === 'list' 
                ? 'bg-green-700 text-white' 
                : 'text-green-700 hover:bg-gray-100'}`}
            >
              Client List
            </button>
            <button
              onClick={() => switchTab('register')}
              className={`px-8 py-3 rounded-2xl font-medium flex items-center gap-2 transition-all ${activeTab === 'register' 
                ? 'bg-green-700 text-white' 
                : 'text-green-700 hover:bg-gray-100'}`}
            >
              <UserPlus size={20} /> Register New Client
            </button>
          </div>
        </div>

        {/* ====================== CLIENT LIST TAB ====================== */}
        {activeTab === 'list' && (
          <>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <p className="text-lg font-medium text-green-700">
                Total Clients: <span className="text-green-800 font-semibold">{filteredClients.length}</span>
              </p>

              <div className="flex gap-3">
                <button 
                  onClick={fetchClients}
                  className="flex items-center gap-2 px-5 py-3 bg-white border border-gray-200 hover:border-green-300 rounded-2xl font-medium"
                >
                  <RefreshCw size={20} /> Refresh
                </button>
                {isDirector && (
                  <button 
                    onClick={handlePrintClientList}
                    className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 hover:border-green-300 rounded-2xl font-medium"
                  >
                    <Printer size={20} /> Print Client List
                  </button>
                )}
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative max-w-md mb-8">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by property, contact person, email or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-2xl focus:border-green-300 focus:ring-1 focus:ring-green-200 outline-none"
              />
            </div>

            {listError && (
              <div className="flex items-center gap-3 p-4 mb-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl">
                <AlertCircle size={22} />
                <span>{listError}</span>
                <button onClick={fetchClients} className="ml-auto underline font-medium">Retry</button>
              </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              {listLoading ? (
                <div className="py-32 flex flex-col items-center">
                  <Loader2 className="w-12 h-12 animate-spin text-green-600" />
                  <p className="mt-4 text-green-700">Loading clients...</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-[#f8faf9]">
                      <tr>
                        <th className="px-6 py-5 text-left font-semibold">Site ID</th>
                        <th className="px-6 py-5 text-left font-semibold">Property Name</th>
                        <th className="px-6 py-5 text-left font-semibold">Contact Person</th>
                        <th className="px-6 py-5 text-left font-semibold">Email</th>
                        <th className="px-6 py-5 text-left font-semibold">Phone</th>
                        <th className="px-6 py-5 text-left font-semibold">Location</th>
                        <th className="px-6 py-5 text-left font-semibold">Status</th>
                        <th className="px-6 py-5 text-center font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredClients.map((client) => (
                        <tr key={client.site_id} className="hover:bg-[#f8faf9] transition-colors">
                          <td className="px-6 py-5 font-mono text-green-700">{client.site_id}</td>
                          <td className="px-6 py-5 font-medium">{client.property_name || client.company_name}</td>
                          <td className="px-6 py-5">{client.contact_name}</td>
                          <td className="px-6 py-5 text-green-700">{client.email}</td>
                          <td className="px-6 py-5">{client.phone || client.primary_phone || '—'}</td>
                          <td className="px-6 py-5 text-sm text-gray-600 truncate max-w-xs">{client.property_location || '—'}</td>
                          <td className="px-6 py-5">
                            <span className={`px-4 py-1.5 text-xs font-semibold rounded-2xl ${client.status?.toLowerCase() === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {client.status || 'Active'}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex justify-center gap-2">
                              <button onClick={() => alert(`View Details for ${client.property_name}`)} className="p-2 hover:bg-gray-100 rounded-xl transition">
                                <Eye size={18} />
                              </button>
                              <button onClick={() => openEditModal(client)} className="p-2 hover:bg-gray-100 rounded-xl transition">
                                <Edit2 size={18} />
                              </button>
                              {isDirector && (
                                <button onClick={() => handleDelete(client.site_id)} className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition">
                                  <Trash2 size={18} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredClients.length === 0 && (
                        <tr>
                          <td colSpan="8" className="py-20 text-center text-gray-500">
                            {searchTerm ? "No matching clients found." : "No clients registered yet."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ====================== REGISTER TAB ====================== */}
        {activeTab === 'register' && (
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <div className="inline-flex p-4 bg-white rounded-2xl shadow-sm mb-4">
                <Building2 className="w-16 h-16 text-green-700" />
              </div>
              <h1 className="text-4xl font-bold text-green-800">New Client Registration</h1>
              <p className="text-green-600 mt-2">Manson Security System</p>
            </div>

            {registerError && (
              <div className="flex items-start gap-3 p-6 mb-8 bg-red-50 border border-red-200 text-red-700 rounded-3xl">
                <AlertCircle className="mt-1" size={24} /> 
                <p>{registerError}</p>
              </div>
            )}

            {success && newClient && (
              <div className="p-10 mb-10 text-center bg-green-50 border border-green-200 rounded-3xl">
                <h2 className="text-3xl font-bold text-green-700 mb-4">✅ Client Registered Successfully!</h2>
                <p className="text-2xl text-green-800">Site ID: <strong>{newClient.site_id}</strong></p>
                <button 
                  onClick={() => switchTab('list')} 
                  className="mt-6 px-10 py-4 bg-green-700 text-white rounded-2xl hover:bg-green-800"
                >
                  View All Clients
                </button>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-10">
              {/* Basic Information */}
              <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
                <h2 className="text-2xl font-semibold mb-6 text-green-800">Basic Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Site ID</label>
                    <input type="text" name="site_id" value={formData.site_id} onChange={handleChange} className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Property Name <span className="text-red-500">*</span></label>
                    <input type="text" name="property_name" value={formData.property_name} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Property Type</label>
                    <input type="text" name="property_type" value={formData.property_type} onChange={handleChange} className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" placeholder="Residential, Commercial..." />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Contact Person <span className="text-red-500">*</span></label>
                    <input type="text" name="contact_name" value={formData.contact_name} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Email Address <span className="text-red-500">*</span></label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Primary Phone <span className="text-red-500">*</span></label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Alternative Phone</label>
                    <input type="tel" name="primary_phone" value={formData.primary_phone} onChange={handleChange} className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block mb-2 text-sm font-medium text-green-700">Full Address (Optional)</label>
                    <textarea name="address" value={formData.address} onChange={handleChange} rows={3} className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                </div>
              </section>

              {/* Location Section */}
              <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
                <h2 className="text-2xl font-semibold mb-6 text-green-800">Property Location</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2">
                    <label className="block mb-2 text-sm font-medium text-green-700">Property Location <span className="text-red-500">*</span></label>
                    <input type="text" name="property_location" value={formData.property_location} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" placeholder="Enter area or landmark" />
                  </div>
                  <div className="flex gap-3 pt-8">
                    <button type="button" onClick={searchLocation} disabled={searching} className="flex-1 py-3 bg-green-700 text-white rounded-2xl hover:bg-green-800 flex items-center justify-center gap-2">
                      <MapPin size={18} /> {searching ? "Searching..." : "Search"}
                    </button>
                    <button type="button" onClick={getGPSLocation} className="flex-1 py-3 border border-green-200 hover:bg-green-50 rounded-2xl">
                      Use GPS
                    </button>
                  </div>
                </div>
                {(formData.latitude || formData.longitude) && (
                  <p className="mt-4 text-sm text-green-600">
                    📍 Lat: {formData.latitude} | Long: {formData.longitude}
                  </p>
                )}
              </section>

              {/* Account Credentials */}
              <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
                <h2 className="text-2xl font-semibold mb-6 text-green-800">Account Credentials</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Password <span className="text-red-500">*</span></label>
                    <input type="password" name="password" value={formData.password} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-green-700">Confirm Password <span className="text-red-500">*</span></label>
                    <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required className="w-full px-5 py-3 border border-gray-200 rounded-2xl focus:border-green-300" />
                  </div>
                </div>
              </section>

              <div className="flex justify-center pt-6">
                <button 
                  type="submit" 
                  disabled={registerLoading}
                  className="flex items-center gap-3 px-16 py-5 bg-green-700 hover:bg-green-800 text-white text-xl font-semibold rounded-3xl transition disabled:opacity-70"
                >
                  {registerLoading ? <Loader2 className="animate-spin" size={28} /> : <UserPlus size={28} />}
                  {registerLoading ? "Registering Client..." : "Register New Client"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-xl max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between rounded-t-3xl">
              <h2 className="text-2xl font-bold text-green-800">Edit Client</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-xl">
                <X size={28} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Add more fields as needed */}
                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">Site ID</label>
                  <input type="text" name="site_id" value={editFormData.site_id} onChange={handleEditChange} className="w-full px-5 py-3 border border-gray-200 rounded-2xl" />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium text-green-700">Property Name</label>
                  <input type="text" name="property_name" value={editFormData.property_name} onChange={handleEditChange} className="w-full px-5 py-3 border border-gray-200 rounded-2xl" />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="flex-1 py-4 border border-gray-300 rounded-2xl font-medium">Cancel</button>
                <button type="submit" disabled={editLoading} className="flex-1 py-4 bg-green-700 text-white rounded-2xl font-medium hover:bg-green-800">
                  {editLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Client;