// src/pages/Client.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, Search, Eye, Edit2, Trash2, UserPlus, RefreshCw,
  Loader2, AlertCircle, Printer, MapPin, X 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { clientApi } from '../config/api';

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

  const allowedRoles = ['general_manager', 'director', 'admin'];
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
      console.error("❌ Error fetching clients:", err);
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

  // ====================== DELETE (Director Only) ======================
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

  // ====================== EDIT MODAL ======================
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
    alert("Edit saved (Backend update endpoint can be connected later)");
    setIsEditModalOpen(false);
    fetchClients();
  };

  // ====================== REGISTER FUNCTIONS ======================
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

      // Reset form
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

  // Switch Tab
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
    <div className="min-h-screen p-6 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <Building2 className="w-10 h-10 text-emerald-400" />
            <h1 className="text-4xl font-bold">Clients Management</h1>
          </div>

          <div className="flex gap-3 bg-gray-900 p-1.5 rounded-3xl border border-gray-800">
            <button onClick={() => switchTab('list')} className={`px-8 py-3 rounded-2xl font-medium transition-all ${activeTab === 'list' ? 'bg-emerald-600 text-white shadow-lg' : 'hover:bg-gray-800 text-gray-400'}`}>
              Client List
            </button>
            <button onClick={() => switchTab('register')} className={`px-8 py-3 rounded-2xl font-medium transition-all flex items-center gap-2 ${activeTab === 'register' ? 'bg-emerald-600 text-white shadow-lg' : 'hover:bg-gray-800 text-gray-400'}`}>
              <UserPlus size={20} /> Register New Client
            </button>
          </div>
        </div>

        {/* CLIENT LIST TAB */}
        {activeTab === 'list' && (
          <>
            <div className="flex items-center justify-between mb-8">
              <p className="text-gray-400">Total Clients: {filteredClients.length}</p>
              <div className="flex gap-4">
                <button onClick={fetchClients} className="flex items-center gap-2 px-5 py-3 font-medium border border-gray-700 rounded-2xl hover:bg-gray-800">
                  <RefreshCw size={20} /> Refresh
                </button>
                {isDirector && (
                  <button onClick={handlePrintClientList} className="flex items-center gap-2 px-6 py-3 font-medium bg-blue-600 hover:bg-blue-700 rounded-2xl">
                    <Printer size={20} /> Print Client List
                  </button>
                )}
              </div>
            </div>

            <div className="relative max-w-md mb-8">
              <Search className="absolute text-gray-400 -translate-y-1/2 left-4 top-1/2" size={20} />
              <input
                type="text"
                placeholder="Search by property, contact, email or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full py-4 pl-12 pr-4 bg-gray-900 border border-gray-700 rounded-2xl focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {listError && (
              <div className="flex justify-between p-4 mb-6 text-red-200 border border-red-700 bg-red-900/50 rounded-2xl">
                <span>{listError}</span>
                <button onClick={fetchClients} className="underline">Retry</button>
              </div>
            )}

            {listLoading ? (
              <div className="flex justify-center py-32">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 mx-auto animate-spin text-emerald-500" />
                  <p className="mt-4">Loading clients...</p>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden bg-gray-900 border border-gray-800 rounded-3xl">
                <table className="w-full">
                  <thead className="bg-gray-800">
                    <tr>
                      <th className="px-6 py-5 text-left">Site ID</th>
                      <th className="px-6 py-5 text-left">Property Name</th>
                      <th className="px-6 py-5 text-left">Contact Person</th>
                      <th className="px-6 py-5 text-left">Email</th>
                      <th className="px-6 py-5 text-left">Phone</th>
                      <th className="px-6 py-5 text-left">Location</th>
                      <th className="px-6 py-5 text-left">Status</th>
                      <th className="px-6 py-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {filteredClients.map((client) => (
                      <tr key={client.site_id} className="transition hover:bg-gray-800/50">
                        <td className="px-6 py-5 font-mono text-emerald-400">{client.site_id}</td>
                        <td className="px-6 py-5 font-medium">{client.property_name || client.company_name}</td>
                        <td className="px-6 py-5">{client.contact_name}</td>
                        <td className="px-6 py-5 text-gray-300">{client.email}</td>
                        <td className="px-6 py-5">{client.phone || client.primary_phone || '—'}</td>
                        <td className="max-w-xs px-6 py-5 text-gray-400 truncate">{client.property_location || '—'}</td>
                        <td className="px-6 py-5">
                          <span className={`px-4 py-1 rounded-full text-xs font-medium ${client.status?.toLowerCase() === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {client.status || 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex justify-center gap-3">
                            <button onClick={() => alert(`View Details:\n\nProperty: ${client.property_name}\nContact: ${client.contact_name}\nEmail: ${client.email}\nPhone: ${client.phone}`)} className="p-2 transition rounded-lg hover:bg-gray-700">
                              <Eye size={18} />
                            </button>
                            <button onClick={() => openEditModal(client)} className="p-2 transition rounded-lg hover:bg-gray-700">
                              <Edit2 size={18} />
                            </button>
                            {isDirector && (
                              <button onClick={() => handleDelete(client.site_id)} className="p-2 text-red-400 transition rounded-lg hover:bg-red-900/50">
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
                          {searchTerm ? "No matching clients found." : "No clients found yet."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* REGISTER TAB - Full Form */}
        {activeTab === 'register' && (
          <div className="max-w-5xl mx-auto">
            <div className="mb-12 text-center">
              <Building2 className="w-16 h-16 mx-auto mb-4 text-emerald-400" />
              <h1 className="text-4xl font-bold">New Client Registration</h1>
              <p className="mt-2 text-gray-400">MANSON SURVEILLANCE SECURITY SYSTEM</p>
            </div>

            {registerError && (
              <div className="flex items-start gap-3 p-6 mb-8 text-red-200 border border-red-700 bg-red-900/70 rounded-2xl">
                <AlertCircle className="mt-1" /> <p>{registerError}</p>
              </div>
            )}

            {success && newClient && (
              <div className="p-8 mb-10 text-center border bg-emerald-900/70 border-emerald-700 rounded-3xl">
                <h2 className="mb-4 text-3xl font-bold text-emerald-300">✅ Client Registered Successfully!</h2>
                <p className="text-2xl">Site ID: <strong>{newClient.site_id}</strong></p>
                <button onClick={() => switchTab('list')} className="px-10 py-4 mt-6 bg-gray-700 hover:bg-gray-600 rounded-2xl">
                  View All Clients
                </button>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-10">
              <section className="p-8 border border-gray-700 bg-gray-900/60 rounded-2xl">
                <h2 className="mb-6 text-2xl font-bold text-emerald-400">Basic Information</h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Site ID</label>
                    <input type="text" name="site_id" value={formData.site_id} onChange={handleChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Property Name *</label>
                    <input type="text" name="property_name" value={formData.property_name} onChange={handleChange} required className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Property Type</label>
                    <input type="text" name="property_type" value={formData.property_type} onChange={handleChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" placeholder="Residential, Commercial, Industrial..." />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Contact Person *</label>
                    <input type="text" name="contact_name" value={formData.contact_name} onChange={handleChange} required className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Email Address *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Phone Number (Primary) *</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-300">Alternative Phone</label>
                    <input type="tel" name="primary_phone" value={formData.primary_phone} onChange={handleChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block mb-2 text-sm font-medium text-gray-300">Full Address (Optional)</label>
                    <textarea name="address" value={formData.address} onChange={handleChange} rows={3} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl focus:border-emerald-500" />
                  </div>
                </div>
              </section>

              {/* Account Credentials & Property Location sections remain the same as your last version */}
              {/* (Account Credentials and Property & Location sections are unchanged for brevity - they are already correct) */}

              <div className="flex justify-center mt-12">
                <button type="submit" disabled={registerLoading} className="flex items-center gap-4 px-16 py-6 text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl hover:brightness-110 disabled:opacity-70">
                  {registerLoading ? <Loader2 className="w-8 h-8 animate-spin" /> : <UserPlus className="w-8 h-8" />}
                  {registerLoading ? "Registering..." : "Register New Client"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {isEditModalOpen && editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-gray-900 border border-gray-700 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="sticky top-0 flex items-center justify-between p-6 bg-gray-900 border-b border-gray-700">
              <h2 className="text-2xl font-bold">Edit Client</h2>
              <button onClick={() => setIsEditModalOpen(false)}><X size={28} /></button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="block mb-2 text-sm font-medium">Site ID</label>
                  <input type="text" name="site_id" value={editFormData.site_id} onChange={handleEditChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl" />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium">Property Name</label>
                  <input type="text" name="property_name" value={editFormData.property_name} onChange={handleEditChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl" />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium">Property Type</label>
                  <input type="text" name="property_type" value={editFormData.property_type} onChange={handleEditChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl" />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium">Contact Person</label>
                  <input type="text" name="contact_name" value={editFormData.contact_name} onChange={handleEditChange} className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl" />
                </div>
                {/* You can add more fields here if needed */}
              </div>

              <div className="flex gap-4 pt-6">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="flex-1 py-4 bg-gray-700 rounded-2xl">Cancel</button>
                <button type="submit" disabled={editLoading} className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 rounded-2xl">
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