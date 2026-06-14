import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Plus, RefreshCw, ChevronLeft, ChevronRight,
  User, Key, X, Save, Edit2, Trash2, ToggleLeft, ToggleRight,
  Search, Shield, Phone, Mail, MapPin, Calendar, Clock, AlertCircle
} from 'lucide-react';
import axios from 'axios';
import UserRow from './UserRow';

// ─── Edit Drawer ────────────────────────────────────────────────────────────
const EditDrawer = ({ user, onClose, onSave, token, apiBase }) => {
  const [form, setForm] = useState({
    first_name:        user.first_name        || '',
    surname:           user.surname           || '',
    email:             user.email             || '',
    phone:             user.phone             || '',
    national_id:       user.national_id       || '',
    dob:               user.dob ? user.dob.split('T')[0] : '',
    gender:            user.gender            || '',
    role:              user.role              || '',
    status:            user.status            || 'pending',
    is_active:         user.is_active         ?? 0,
    shift_type:        user.shift_type        || '',
    zone:              user.zone              || '',
    default_site_id:   user.default_site_id   || '',
    residence_county:  user.residence_county  || '',
    home_county:       user.home_county       || '',
    marital_status:    user.marital_status    || '',
    school_level:      user.school_level      || '',
    native_language:   user.native_language   || '',
    about_me:          user.about_me          || '',
    why_manson:        user.why_manson        || '',
    how_did_you_know:  user.how_did_you_know  || '',
    referee_name:      user.referee_name      || '',
    referee_phone:     user.referee_phone     || '',
    referee_national_id: user.referee_national_id || '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await axios.put(
        `${apiBase}/api/users/${user.staff_id}`,
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      onSave();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const Field = ({ label, name, type = 'text', options }) => (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold tracking-wider text-green-700 uppercase">{label}</label>
      {options ? (
        <select
          value={form[name]}
          onChange={e => set(name, e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-green-200 rounded-xl focus:outline-none focus:border-emerald-500"
        >
          <option value="">— select —</option>
          {options.map(o => (
            <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={form[name]}
          onChange={e => set(name, e.target.value)}
          className="px-3 py-2 text-sm border border-green-200 rounded-xl focus:outline-none focus:border-emerald-500"
        />
      )}
    </div>
  );

  const TextArea = ({ label, name }) => (
    <div className="flex flex-col col-span-2 gap-1">
      <label className="text-xs font-semibold tracking-wider text-green-700 uppercase">{label}</label>
      <textarea
        rows={3}
        value={form[name]}
        onChange={e => set(name, e.target.value)}
        className="px-3 py-2 text-sm border border-green-200 resize-none rounded-xl focus:outline-none focus:border-emerald-500"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
      <div className="flex flex-col w-full h-full max-w-2xl overflow-hidden bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-green-100 bg-green-50">
          <div>
            <h2 className="text-xl font-bold text-green-800">Edit User</h2>
            <p className="text-sm text-green-600 font-mono mt-0.5">{user.staff_id}</p>
          </div>
          <button onClick={onClose} className="p-2 transition-colors hover:bg-green-100 rounded-xl">
            <X size={20} className="text-green-700" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-6 py-6 space-y-6 overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-red-700 border border-red-200 bg-red-50 rounded-xl">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          {/* Personal */}
          <section>
            <h3 className="flex items-center gap-2 mb-3 text-sm font-bold tracking-widest text-green-800 uppercase">
              <User size={14} /> Personal Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="First Name"      name="first_name" />
              <Field label="Surname"         name="surname" />
              <Field label="Email"           name="email"  type="email" />
              <Field label="Phone"           name="phone"  type="tel" />
              <Field label="National ID"     name="national_id" />
              <Field label="Date of Birth"   name="dob"    type="date" />
              <Field label="Gender"          name="gender" options={['male','female','other']} />
              <Field label="Marital Status"  name="marital_status"
                options={['single','married','divorced','widowed']} />
              <Field label="Residence County" name="residence_county" />
              <Field label="Home County"      name="home_county" />
              <Field label="Native Language"  name="native_language" />
              <Field label="School Level"     name="school_level"
                options={['primary','secondary','certificate','diploma','degree','postgraduate']} />
            </div>
          </section>

          {/* Employment */}
          <section>
            <h3 className="flex items-center gap-2 mb-3 text-sm font-bold tracking-widest text-green-800 uppercase">
              <Shield size={14} /> Employment
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Role"   name="role"
                options={['director','general manager','supervisor','hr','guard','receptionist',
                          'accountant','operational manager','admin','sales and marketing','client']} />
              <Field label="Status" name="status"
                options={['pending','approved','inactive','rejected']} />
              <Field label="Shift Type"      name="shift_type"
                options={['day','night','rotating']} />
              <Field label="Zone"            name="zone" />
              <Field label="Default Site ID" name="default_site_id" />
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold tracking-wider text-green-700 uppercase">Active</label>
                <button
                  type="button"
                  onClick={() => set('is_active', form.is_active ? 0 : 1)}
                  className={`flex items-center gap-2 w-fit px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    form.is_active
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}
                >
                  {form.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                  {form.is_active ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>
          </section>

          {/* Referee */}
          <section>
            <h3 className="flex items-center gap-2 mb-3 text-sm font-bold tracking-widest text-green-800 uppercase">
              <Phone size={14} /> Referee
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Referee Name"       name="referee_name" />
              <Field label="Referee Phone"      name="referee_phone"       type="tel" />
              <Field label="Referee National ID" name="referee_national_id" />
            </div>
          </section>

          {/* Narrative */}
          <section>
            <h3 className="flex items-center gap-2 mb-3 text-sm font-bold tracking-widest text-green-800 uppercase">
              <Mail size={14} /> Background
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <TextArea label="About Me"            name="about_me" />
              <TextArea label="Why Manson Security?" name="why_manson" />
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold tracking-wider text-green-700 uppercase">
                  How Did You Know Us?
                </label>
                <input
                  type="text"
                  value={form.how_did_you_know}
                  onChange={e => set('how_did_you_know', e.target.value)}
                  className="px-3 py-2 text-sm border border-green-200 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 px-6 py-4 border-t border-green-100 bg-green-50">
          <button
            onClick={onClose}
            className="flex-1 py-3 font-medium text-green-700 transition-colors border border-green-200 rounded-2xl hover:bg-white"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center flex-1 gap-2 py-3 font-semibold text-white transition-all bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-400 rounded-2xl"
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── User Detail Row ─────────────────────────────────────────────────────────
const UserTableRow = ({ user, currentRole, onToggleStatus, onOpenPasswordModal, onDrop, onEdit }) => {
  const statusColor = user.accountStatus === 'active'
    ? 'bg-emerald-100 text-emerald-800'
    : 'bg-gray-100 text-gray-500';

  return (
    <tr className="transition-colors hover:bg-green-50/50 group">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center text-sm font-bold w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
            {(user.first_name?.[0] || '?').toUpperCase()}
          </div>
          <div>
            <p className="font-semibold leading-tight text-green-800">{user.name}</p>
            <p className="font-mono text-xs text-green-500">{user.staff_id}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-sm text-green-700">{user.email || '—'}</td>
      <td className="px-6 py-4 text-sm text-green-700">{user.phone || '—'}</td>
      {currentRole !== 'supervisor' && (
        <td className="px-6 py-4">
          <span className="px-3 py-1 text-xs font-semibold tracking-wide text-green-700 uppercase bg-green-100 rounded-lg">
            {user.role}
          </span>
        </td>
      )}
      <td className="px-6 py-4 text-sm text-green-700">{user.national_id || '—'}</td>
      <td className="px-6 py-4 text-sm text-green-700">{user.zone || '—'}</td>
      <td className="px-6 py-4 text-sm text-green-700">{user.shift_type || '—'}</td>
      {currentRole !== 'supervisor' && (
        <td className="px-6 py-4">
          <span className={`text-xs font-semibold px-3 py-1 rounded-lg capitalize ${statusColor}`}>
            {user.accountStatus}
          </span>
        </td>
      )}
      {currentRole === 'director' && (
        <td className="px-6 py-4">
          <div className="flex items-center gap-1 transition-opacity opacity-0 group-hover:opacity-100">
            <button
              onClick={() => onEdit(user)}
              title="Edit"
              className="p-2 text-blue-600 transition-colors rounded-lg hover:bg-blue-50"
            >
              <Edit2 size={15} />
            </button>
            <button
              onClick={() => onOpenPasswordModal(user.staff_id)}
              title="Reset Password"
              className="p-2 text-yellow-600 transition-colors rounded-lg hover:bg-yellow-50"
            >
              <Key size={15} />
            </button>
            <button
              onClick={() => onToggleStatus(user.staff_id)}
              title="Toggle Status"
              className="p-2 transition-colors rounded-lg hover:bg-emerald-50 text-emerald-600"
            >
              {user.accountStatus === 'active' ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
            </button>
            <button
              onClick={() => onDrop(user.staff_id)}
              title="Delete"
              className="p-2 text-red-500 transition-colors rounded-lg hover:bg-red-50"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </td>
      )}
    </tr>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────
const UserList = () => {
  const { user, token } = useAuth();
  const currentRole = user?.role?.toLowerCase() || 'supervisor';

  const [users, setUsers]       = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');

  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;

  // Edit drawer
  const [editingUser, setEditingUser] = useState(null);

  // Add User Modal
  const [showAddModal, setShowAddModal]   = useState(false);
  const [newUser, setNewUser]             = useState({ first_name: '', surname: '', email: '', role: 'guard', site_id: '' });
  const [submitting, setSubmitting]       = useState(false);

  // Password Reset Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedStaffId, setSelectedStaffId]     = useState('');
  const [newPassword, setNewPassword]             = useState('');
  const [pwdError, setPwdError]                   = useState('');
  const [pwdSuccess, setPwdSuccess]               = useState('');
  const [pwdLoading, setPwdLoading]               = useState(false);

  let API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5001')
    .replace(/\/$/, '').replace(/\/api$/, '');

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchUsers = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      setError('');
      const response = await axios.get(`${API_BASE}/api/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const usersData = response.data?.data || response.data || [];

      const transformed = usersData.map((u, i) => ({
        ...u,
        _key: u.staff_id || u.id || u._id || u.email || `${i}-${Date.now()}`,
        // ← Fix: schema uses first_name (lowercase), not firstName
        name: `${u.first_name || ''} ${u.surname || ''}`.trim() || u.contact_name || 'Unnamed User',
        role: (u.role || 'staff').toLowerCase(),
        siteId: u.default_site_id || u.site_id || '—',
        accountStatus: ['approved', 'active'].includes(u.status) || u.is_active === 1
          ? 'active' : 'inactive',
      }));

      setUsers(transformed);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
      setUsers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { if (token) fetchUsers(); }, [token]);

  // ── Filtering & Pagination ─────────────────────────────────────────────────
  const allRoles = [...new Set(users.map(u => u.role))].filter(Boolean).sort();

  const filtered = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase())
      || u.email?.toLowerCase().includes(searchTerm.toLowerCase())
      || u.staff_id?.toLowerCase().includes(searchTerm.toLowerCase())
      || u.national_id?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const totalPages    = Math.ceil(filtered.length / usersPerPage);
  const paginated     = filtered.slice((currentPage - 1) * usersPerPage, currentPage * usersPerPage);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleToggleStatus = async (id) => {
    if (!id) return alert('User ID is missing');
    try {
      await axios.patch(`${API_BASE}/api/users/${id}/toggle-status`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchUsers(true);
    } catch (err) { alert(err.response?.data?.message || 'Failed to toggle status'); }
  };

  const handleDropUser = async (id) => {
    if (currentRole !== 'director') return;
    if (!id) return alert('User ID is missing');
    if (!window.confirm('Permanently delete this user?')) return;
    try {
      await axios.delete(`${API_BASE}/api/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchUsers(true);
    } catch (err) { alert(err.response?.data?.message || 'Failed to delete user'); }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API_BASE}/api/users`, newUser, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setShowAddModal(false);
      setNewUser({ first_name: '', surname: '', email: '', role: 'guard', site_id: '' });
      await fetchUsers(true);
      alert('User added successfully!');
    } catch (err) { alert(err.response?.data?.message || 'Failed to add user'); }
    finally { setSubmitting(false); }
  };

  const handleAdminPasswordReset = async (e) => {
    e.preventDefault();
    setPwdError(''); setPwdSuccess('');
    if (!newPassword || newPassword.trim().length < 6) {
      return setPwdError('Password must be at least 6 characters.');
    }
    setPwdLoading(true);
    try {
      const res = await axios.patch(
        `${API_BASE}/api/auth/admin/users/${selectedStaffId}/password`,
        { newPassword: newPassword.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.success) {
        setPwdSuccess(res.data.message || 'Password updated!');
        setNewPassword('');
        setTimeout(() => { setShowPasswordModal(false); setPwdSuccess(''); }, 1600);
      }
    } catch (err) {
      setPwdError(err.response?.data?.message || 'Failed to reset password.');
    } finally { setPwdLoading(false); }
  };

  const openPasswordModal = (staffId) => {
    setSelectedStaffId(staffId);
    setNewPassword(''); setPwdError(''); setPwdSuccess('');
    setShowPasswordModal(true);
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 mx-auto border-4 rounded-full border-emerald-600 border-t-transparent animate-spin" />
        <p className="mt-4 text-green-800">Loading users…</p>
      </div>
    </div>
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      <div className="px-6 py-8 mx-auto max-w-7xl md:px-10">

        {/* Header */}
        <div className="flex flex-col justify-between gap-6 mb-8 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-green-800">
              <User className="w-8 h-8 text-emerald-700" />
              User Management
              {currentRole === 'director' && (
                <span className="text-base font-normal text-green-500">(Director)</span>
              )}
            </h1>
            <p className="mt-1 text-sm text-green-600">
              {filtered.length} of {users.length} users
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchUsers(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-5 py-2.5 font-medium transition-all bg-white border border-green-200 hover:border-emerald-300 rounded-2xl text-sm"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            {currentRole === 'director' && (
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-2xl text-sm"
              >
                <Plus size={18} /> Add User
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-5 py-4 mb-6 text-sm text-red-700 border border-red-200 bg-red-50 rounded-2xl">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-col gap-3 mb-6 sm:flex-row">
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute text-green-400 -translate-y-1/2 left-4 top-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, staff ID, national ID…"
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full py-3 pl-10 pr-5 text-sm bg-white border border-green-100 outline-none rounded-2xl focus:border-emerald-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={e => { setRoleFilter(e.target.value); setCurrentPage(1); }}
            className="px-4 py-3 text-sm text-green-700 bg-white border border-green-100 rounded-2xl focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Roles</option>
            {allRoles.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="overflow-hidden bg-white border border-green-100 shadow-sm rounded-3xl">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-green-50">
                <tr>
                  <th className="px-6 py-4 font-semibold text-left">Name / ID</th>
                  <th className="px-6 py-4 font-semibold text-left">Email</th>
                  <th className="px-6 py-4 font-semibold text-left">Phone</th>
                  {currentRole !== 'supervisor' && <th className="px-6 py-4 font-semibold text-left">Role</th>}
                  <th className="px-6 py-4 font-semibold text-left">National ID</th>
                  <th className="px-6 py-4 font-semibold text-left">Zone</th>
                  <th className="px-6 py-4 font-semibold text-left">Shift</th>
                  {currentRole !== 'supervisor' && <th className="px-6 py-4 font-semibold text-left">Status</th>}
                  {currentRole === 'director' && <th className="px-6 py-4 font-semibold text-center">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {paginated.map(u => (
                  <UserTableRow
                    key={u._key}
                    user={u}
                    currentRole={currentRole}
                    onToggleStatus={handleToggleStatus}
                    onOpenPasswordModal={openPasswordModal}
                    onDrop={handleDropUser}
                    onEdit={setEditingUser}
                  />
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-6 py-20 text-center text-green-400">
                      No users match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-2 mt-6">
            <p className="text-sm text-green-600">
              Showing {(currentPage - 1) * usersPerPage + 1}–
              {Math.min(currentPage * usersPerPage, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2.5 bg-white border border-green-200 rounded-xl hover:bg-green-50 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="px-5 py-2.5 text-sm font-medium bg-white border border-green-100 rounded-xl">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2.5 bg-white border border-green-200 rounded-xl hover:bg-green-50 disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Edit Drawer ── */}
      {editingUser && (
        <EditDrawer
          user={editingUser}
          token={token}
          apiBase={API_BASE}
          onClose={() => setEditingUser(null)}
          onSave={() => { setEditingUser(null); fetchUsers(true); }}
        />
      )}

      {/* ── Add User Modal ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="w-full max-w-lg mx-4 bg-white rounded-3xl">
            <div className="p-8">
              <h2 className="mb-6 text-2xl font-bold text-green-800">Add New User</h2>
              <form onSubmit={handleAddUser} className="space-y-4">
                <input type="text" placeholder="First Name" required
                  value={newUser.first_name}
                  onChange={e => setNewUser({ ...newUser, first_name: e.target.value })}
                  className="w-full px-5 py-3 text-sm border border-green-200 rounded-2xl focus:outline-none focus:border-emerald-500"
                />
                <input type="text" placeholder="Surname" required
                  value={newUser.surname}
                  onChange={e => setNewUser({ ...newUser, surname: e.target.value })}
                  className="w-full px-5 py-3 text-sm border border-green-200 rounded-2xl focus:outline-none focus:border-emerald-500"
                />
                <input type="email" placeholder="Email" required
                  value={newUser.email}
                  onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                  className="w-full px-5 py-3 text-sm border border-green-200 rounded-2xl focus:outline-none focus:border-emerald-500"
                />
                <select
                  value={newUser.role}
                  onChange={e => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full px-5 py-3 text-sm border border-green-200 rounded-2xl focus:outline-none focus:border-emerald-500"
                >
                  {['guard','supervisor','hr','admin','receptionist','accountant',
                    'operational manager','sales and marketing','client'].map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <div className="flex gap-4 pt-2">
                  <button type="button" onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 text-sm border border-green-200 rounded-2xl">Cancel</button>
                  <button type="submit" disabled={submitting}
                    className="flex-1 py-3 text-sm text-white bg-emerald-700 rounded-2xl disabled:bg-gray-400">
                    {submitting ? 'Adding…' : 'Add User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Password Reset Modal ── */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md mx-4 bg-white border border-green-100 shadow-2xl rounded-3xl">
            <div className="p-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <Key className="w-5 h-5 text-emerald-700" />
                </div>
                <h2 className="text-xl font-bold text-green-800">Reset Password</h2>
              </div>
              <p className="mb-6 text-sm text-green-600">
                Staff ID:{' '}
                <span className="font-mono bg-green-50 px-2 py-0.5 rounded-lg text-green-700 border border-green-100">
                  {selectedStaffId}
                </span>
              </p>
              <form onSubmit={handleAdminPasswordReset} className="space-y-4">
                <div>
                  <label className="block mb-2 text-xs font-semibold tracking-wider text-green-700 uppercase">
                    New Password
                  </label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-5 py-3 font-mono text-sm border border-green-200 rounded-2xl focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                {pwdError   && <div className="p-3 text-sm text-red-600 border border-red-100 bg-red-50 rounded-xl">{pwdError}</div>}
                {pwdSuccess && <div className="p-3 text-sm border bg-emerald-50 text-emerald-700 border-emerald-100 rounded-xl">{pwdSuccess}</div>}
                <div className="flex gap-4 pt-1">
                  <button type="button" disabled={pwdLoading}
                    onClick={() => { setShowPasswordModal(false); setPwdError(''); setPwdSuccess(''); }}
                    className="flex-1 py-3 text-sm text-green-700 border border-green-200 rounded-2xl">Cancel</button>
                  <button type="submit" disabled={pwdLoading || !newPassword.trim()}
                    className="flex-1 py-3 text-sm font-semibold text-white transition-all bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-400 rounded-2xl">
                    {pwdLoading ? 'Updating…' : 'Save Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserList;
