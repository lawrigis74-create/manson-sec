// src/pages/AdminApplications.jsx
import React, { useState, useEffect } from 'react';
import { 
  X, Users, User, Eye, Search, CheckCircle, XCircle, 
  RefreshCw, ShieldCheck, FileText, MapPin, ExternalLink 
} from 'lucide-react';

const AdminApplications = () => {
  const [applications, setApplications] = useState([]);
  const [filteredApps, setFilteredApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedApp, setSelectedApp] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // BASE URL for assets - adjust if your backend port changes
  const ASSET_URL = 'http://localhost:5001/uploads';

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('http://localhost:5001/api/auth/applications', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      const result = await response.json();

      if (response.ok) {
        setApplications(result.data || []);
        setFilteredApps(result.data || []);
      } else {
        setError(result.message || 'Failed to load applications');
      }
    } catch (err) {
      setError('Cannot connect to server. Please check if backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  // Filtering Logic
  useEffect(() => {
    let result = [...applications];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(app =>
        `${app.firstName || ''} ${app.surname || ''}`.toLowerCase().includes(term) ||
        app.email?.toLowerCase().includes(term) ||
        app.idNumber?.includes(term) ||
        app.phone?.includes(term)
      );
    }
    if (roleFilter !== 'all') result = result.filter(app => app.role === roleFilter);
    if (statusFilter !== 'all') result = result.filter(app => app.status === statusFilter);
    setFilteredApps(result);
  }, [searchTerm, roleFilter, statusFilter, applications]);

  const openDetails = (app) => {
    setSelectedApp(app);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedApp(null);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'approved': return 'bg-green-100 text-green-700 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  const handleApprove = async (id) => {
    if (!id) return;
    setActionLoading(id);
    try {
      const response = await fetch(`http://localhost:5001/api/auth/applications/${id}/approve`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (response.ok) {
        setSuccessMessage('Application approved successfully!');
        fetchApplications();
        setTimeout(() => setSuccessMessage(''), 3000);
        closeModal();
      } else {
        const res = await response.json();
        alert(res.message || 'Failed to approve');
      }
    } catch (err) {
      alert('Error approving application');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Are you sure you want to reject this application?')) return;
    setActionLoading(id);
    try {
      const response = await fetch(`http://localhost:5001/api/auth/applications/${id}/reject`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
      });
      if (response.ok) {
        setSuccessMessage('Application rejected successfully!');
        fetchApplications();
        setTimeout(() => setSuccessMessage(''), 3000);
        closeModal();
      } else {
        const res = await response.json();
        alert(res.message || 'Failed to reject');
      }
    } catch (err) {
      alert('Error rejecting application');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="flex items-center gap-3 text-4xl font-bold text-green-800">
              <Users className="w-10 h-10" />
              All Applications
            </h1>
            <p className="mt-1 font-medium text-green-600">AutoGuard-Pro Staff Management</p>
          </div>
          <button
            onClick={fetchApplications}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 text-white transition bg-green-700 shadow-lg rounded-2xl hover:bg-green-800 disabled:opacity-70 shadow-green-100"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh List
          </button>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="flex items-center gap-3 p-4 mb-6 text-green-700 border border-green-200 bg-green-50 rounded-2xl animate-in fade-in slide-in-from-top-2">
            <CheckCircle className="w-5 h-5" />
            <span className="font-bold">{successMessage}</span>
          </div>
        )}

        {/* Filters Section */}
        <div className="p-6 mb-8 bg-white shadow-sm rounded-[2rem] border border-gray-100">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[300px]">
              <div className="relative">
                <Search className="absolute text-gray-400 left-4 top-4" />
                <input
                  type="text"
                  placeholder="Search by name, email, ID or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full py-4 pl-12 pr-4 transition-all border-none outline-none bg-gray-50 rounded-2xl focus:ring-2 focus:ring-green-500/20"
                />
              </div>
            </div>

            <select 
              value={roleFilter} 
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-6 py-4 font-medium border-none outline-none bg-gray-50 rounded-2xl focus:ring-2 focus:ring-green-500/20"
            >
              <option value="all">All Roles</option>
              <option value="guard">Guard</option>
              <option value="supervisor">Supervisor</option>
              <option value="staff">Staff</option>
              <option value="hr">HR</option>
              <option value="admin">Admin</option>
            </select>

            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-6 py-4 font-medium border-none outline-none bg-gray-50 rounded-2xl focus:ring-2 focus:ring-green-500/20"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Applications Table */}
        <div className="overflow-hidden bg-white shadow-sm rounded-[2rem] border border-gray-100">
          {loading && applications.length === 0 ? (
            <div className="p-24 text-center">
              <div className="mx-auto border-4 border-green-600 rounded-full w-14 h-14 border-t-transparent animate-spin" />
              <p className="mt-6 text-lg font-bold text-green-700">Retrieving staff records...</p>
            </div>
          ) : error ? (
            <div className="p-16 font-medium text-center text-red-500">
              <XCircle className="w-12 h-12 mx-auto mb-4 opacity-20" />
              {error}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="px-8 py-6 text-xs font-bold tracking-widest text-gray-400 uppercase">Applicant</th>
                    <th className="px-6 py-6 text-xs font-bold tracking-widest text-gray-400 uppercase">Position</th>
                    <th className="px-6 py-6 text-xs font-bold tracking-widest text-gray-400 uppercase">Contact Info</th>
                    <th className="px-6 py-6 text-xs font-bold tracking-widest text-gray-400 uppercase">Status</th>
                    <th className="px-6 py-6 text-xs font-bold tracking-widest text-gray-400 uppercase">Applied On</th>
                    <th className="px-8 py-6 text-xs font-bold tracking-widest text-center text-gray-400 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredApps.map((app) => (
                    <tr key={app.staff_id || app.id} className="transition-colors group hover:bg-green-50/30">
                      <td className="px-8 py-6">
                        <div className="text-lg font-bold text-green-900">
                          {app.firstName} {app.surname}
                        </div>
                        <div className="mt-1 font-mono text-xs tracking-tighter text-gray-400 uppercase">ID: {app.idNumber}</div>
                      </td>
                      <td className="px-6 py-6">
                        <span className="px-3 py-1 text-sm font-bold tracking-tight text-gray-600 uppercase bg-gray-100 rounded-lg">
                          {app.role}
                        </span>
                      </td>
                      <td className="px-6 py-6">
                        <div className="font-medium text-gray-700">{app.email}</div>
                        <div className="text-sm font-medium text-gray-400">{app.phone}</div>
                      </td>
                      <td className="px-6 py-6">
                        <span className={`px-4 py-1.5 text-xs font-black rounded-full border uppercase tracking-wider ${getStatusColor(app.status)}`}>
                          {app.status || 'pending'}
                        </span>
                      </td>
                      <td className="px-6 py-6 text-sm font-medium text-gray-500">
                        {new Date(app.createdAt || app.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-8 py-6 text-center">
                        <button
                          onClick={() => openDetails(app)}
                          className="inline-flex items-center gap-2 px-6 py-3 font-bold text-white transition-all bg-green-700 shadow-md rounded-2xl hover:bg-green-800 active:scale-95 shadow-green-100"
                        >
                          <Eye size={18} />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredApps.length === 0 && !loading && (
                <div className="flex flex-col items-center p-20 text-center">
                  <Search className="w-16 h-16 mb-4 text-gray-100" />
                  <p className="text-xl font-medium text-gray-400">No applications match your current filters.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ==================== FULL APPLICATION MODAL ==================== */}
      {showModal && selectedApp && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] max-w-6xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-[0_35px_60px_-15px_rgba(0,0,0,0.3)] border border-white/20">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-8 border-b bg-gradient-to-r from-green-50/50 to-white">
              <div className="flex items-center gap-6">
                <div className="flex items-center justify-center w-20 h-20 text-3xl font-black text-white bg-green-700 shadow-xl rounded-3xl">
                  {selectedApp.firstName?.[0]}{selectedApp.surname?.[0]}
                </div>
                <div>
                  <h2 className="text-4xl font-black leading-none tracking-tight text-gray-900">
                    {selectedApp.firstName} {selectedApp.surname}
                  </h2>
                  <div className="flex items-center gap-3 mt-3">
                    <span className="px-4 py-1 text-xs font-black tracking-widest text-green-700 uppercase bg-green-100 border border-green-200 rounded-full">
                      {selectedApp.role || 'Applicant'}
                    </span>
                    <span className="text-gray-300">|</span>
                    <span className="font-bold text-gray-500">{selectedApp.email}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={closeModal} 
                className="p-3 text-gray-400 transition-all rounded-2xl hover:bg-red-50 hover:text-red-500"
              >
                <X size={36} strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex-1 p-10 space-y-12 overflow-auto bg-gray-50/30">
              {/* Professional Summary */}
              {(selectedApp.description || selectedApp.about_me) && (
                <div className="relative p-8 bg-white border border-gray-100 shadow-sm rounded-3xl">
                  <div className="absolute -left-1 top-8 bottom-8 w-1.5 bg-green-600 rounded-full"></div>
                  <h4 className="mb-4 text-xs font-black tracking-widest text-green-700 uppercase">Professional Statement</h4>
                  <p className="text-xl italic font-medium leading-relaxed text-gray-700">
                    "{selectedApp.description || selectedApp.about_me}"
                  </p>
                </div>
              )}

              {/* Personal Profile Section */}
              <section className="p-10 bg-white border border-gray-100 shadow-sm rounded-[2rem]">
                <h3 className="flex items-center gap-3 mb-10 text-2xl font-black text-gray-800">
                  <div className="p-2 text-green-700 bg-green-100 rounded-xl"><User size={24} /></div>
                  Personal Dossier
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-12">
                   <DataField label="National ID" value={selectedApp.idNumber} />
                   <DataField label="Phone Number" value={selectedApp.phone} />
                   <DataField label="Gender" value={selectedApp.gender} />
                   <DataField label="Date of Birth" value={selectedApp.dob} />
                   <DataField label="Marital Status" value={selectedApp.maritalStatus} />
                   <DataField label="Client Location" value={selectedApp.clientLocation} />
                   <DataField label="Native Language" value={selectedApp.nativeLanguage} />
                   <div className="col-span-1">
                      <p className="mb-2 text-xs font-black tracking-widest text-gray-400 uppercase">Status</p>
                      <span className={`inline-flex items-center px-6 py-2 rounded-xl text-sm font-black shadow-sm border ${getStatusColor(selectedApp.status)}`}>
                        {selectedApp.status || 'pending'}
                      </span>
                   </div>
                </div>
              </section>

              {/* Background & Referral */}
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <section className="p-10 bg-white border border-gray-100 shadow-sm rounded-[2rem]">
                  <h3 className="flex items-center gap-2 pb-4 mb-8 text-xl font-black text-gray-800 border-b">
                    <MapPin size={20} className="text-green-600" /> Education & Residence
                  </h3>
                  <div className="space-y-2">
                     <DataField inline label="Highest Education" value={selectedApp.schoolLevel} />
                     <DataField inline label="Residence County" value={selectedApp.residenceCounty} />
                     <DataField inline label="Home County" value={selectedApp.homeCounty} />
                  </div>
                </section>

                <section className="p-10 bg-white border border-gray-100 shadow-sm rounded-[2rem]">
                  <h3 className="pb-4 mb-8 text-xl font-black text-gray-800 border-b">Recruitment Metadata</h3>
                  <div className="space-y-6">
                    <DataField inline label="Referral Source" value={selectedApp.howDidYouKnow} />
                    <div>
                      <p className="mb-3 text-xs font-black tracking-widest text-gray-400 uppercase">Motivation for joining</p>
                      <p className="p-5 text-sm font-medium leading-relaxed text-gray-600 border-2 border-gray-100 border-dashed bg-gray-50/50 rounded-2xl">
                        {selectedApp.whyManson || 'Candidate did not provide a specific reason.'}
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* Referee Section */}
              {selectedApp.refereeName && (
                <section className="p-10 text-white bg-slate-900 shadow-2xl rounded-[2.5rem] relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><ShieldCheck size={120} /></div>
                  <h3 className="relative z-10 flex items-center gap-3 mb-10 text-2xl font-black">
                    <ShieldCheck size={28} className="text-green-400" /> Security Clearance Referee
                  </h3>
                  <div className="relative z-10 grid grid-cols-1 gap-10 md:grid-cols-3">
                    <div>
                      <p className="mb-2 text-xs font-black tracking-widest text-green-400 uppercase">Full Name</p>
                      <p className="text-xl font-bold">{selectedApp.refereeName}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-black tracking-widest text-green-400 uppercase">National ID</p>
                      <p className="text-xl font-bold tracking-tight">{selectedApp.refereeIdNumber}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-black tracking-widest text-green-400 uppercase">Contact Phone</p>
                      <p className="text-xl font-bold">{selectedApp.refereePhone}</p>
                    </div>
                  </div>
                </section>
              )}

              {/* Documents Section */}
              <section>
                <h3 className="mb-10 text-3xl font-black tracking-tight text-gray-800">Verification Documents</h3>
                <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
                    {/* Replace your current DocumentPreview lines with this safer check */}
                        <DocumentPreview 
                        title="National ID (Front)" 
                        path={selectedApp.idFrontPath || selectedApp.idfrontpath || selectedApp.id_front} 
                        baseUrl={ASSET_URL} 
                        />
                        <DocumentPreview 
                        title="National ID (Back)" 
                        path={selectedApp.idBackPath || selectedApp.idbackpath || selectedApp.id_back} 
                        baseUrl={ASSET_URL} 
                        />

                </div>
                
                {selectedApp.supportDocsPaths && (
                  <div className="mt-16">
                    <div className="flex items-center gap-4 mb-8">
                      <h4 className="text-sm font-black text-gray-400 uppercase tracking-[0.2em]">Additional Support Files</h4>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {(() => {
                        try {
                          const docs = typeof selectedApp.supportDocsPaths === 'string' 
                            ? JSON.parse(selectedApp.supportDocsPaths || '[]')
                            : selectedApp.supportDocsPaths;
                          return Array.isArray(docs) && docs.map((doc, idx) => (
                             <SupportDocCard key={idx} fileName={doc} baseUrl={ASSET_URL} />
                          ));
                        } catch (e) { return null; }
                      })()}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-between p-10 px-12 bg-white border-t-2 border-gray-50">
              <div className="flex flex-col text-sm font-bold tracking-tighter text-gray-400 uppercase">
                <span>Application Timestamp:</span>
                <span className="text-lg text-gray-900">
                   {new Date(selectedApp.createdAt || selectedApp.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => handleReject(selectedApp.staff_id || selectedApp.id)}
                  className="px-10 py-5 font-black text-red-600 transition-all border-2 border-red-50 rounded-2xl hover:bg-red-50 hover:border-red-500 active:scale-95"
                >
                  Reject Application
                </button>
                <button
                  onClick={() => handleApprove(selectedApp.staff_id || selectedApp.id)}
                  className="flex items-center gap-3 px-12 py-5 font-black text-white transition-all bg-green-700 shadow-2xl shadow-green-200 rounded-2xl hover:bg-green-800 hover:-translate-y-1 active:scale-95"
                >
                  <CheckCircle size={24} strokeWidth={3} /> Approve & Onboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- HELPER COMPONENTS ---

const DataField = ({ label, value, inline = false }) => (
  <div className={`${inline ? 'flex justify-between items-center py-3 border-b border-gray-50' : ''}`}>
    <p className="text-xs font-black tracking-widest text-gray-400 uppercase">{label}</p>
    <p className={`text-gray-800 font-bold ${inline ? 'text-right' : 'mt-2 text-lg'}`}>{value || <span className="text-gray-200">Not Specified</span>}</p>
  </div>
);

const DocumentPreview = ({ title, path, baseUrl }) => (
  path ? (
    <div className="space-y-4">
      <div className="flex items-end justify-between px-2">
        <p className="text-sm font-black tracking-widest text-gray-700 uppercase">{title}</p>
        <a href={`${baseUrl}/${path}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-black text-green-700 transition-colors hover:text-green-800">
          <ExternalLink size={14} /> FULL VIEW
        </a>
      </div>
      <div className="relative overflow-hidden bg-white border-8 border-white shadow-xl group rounded-[2rem]">
        <img 
          src={`${baseUrl}/${path}`} 
          alt={title} 
          className="object-cover w-full transition-transform duration-700 h-80 group-hover:scale-110 opacity-90 group-hover:opacity-100" 
        />
        <div className="absolute inset-0 transition-opacity opacity-0 pointer-events-none bg-black/20 group-hover:opacity-100" />
      </div>
    </div>
  ) : (
    <div className="h-80 bg-gray-100 rounded-[2rem] border-4 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-300">
        <FileText size={48} className="mb-2 opacity-20" />
        <span className="text-xs font-bold tracking-widest uppercase">{title} Missing</span>
    </div>
  )
);

const SupportDocCard = ({ fileName, baseUrl }) => (
  <a
    href={`${baseUrl}/${fileName}`}
    target="_blank"
    rel="noreferrer"
    className="flex items-center gap-4 p-5 transition-all bg-white border border-gray-100 rounded-2xl hover:border-green-500 hover:shadow-xl group"
  >
    <div className="flex items-center justify-center text-green-600 transition-all shadow-sm w-14 h-14 bg-green-50 rounded-xl group-hover:bg-green-700 group-hover:text-white">
      <FileText size={28} />
    </div>
    <div className="overflow-hidden">
      <p className="text-sm font-black text-gray-800 truncate transition-colors group-hover:text-green-700">{fileName}</p>
      <p className="text-xs font-bold tracking-tighter text-gray-400 uppercase">Support Attachment</p>
    </div>
  </a>
);

export default AdminApplications;