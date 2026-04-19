// src/pages/UserList.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2, Edit2, Shield, Users } from 'lucide-react';

const UserList = () => {
  const { user } = useAuth();
  const currentRole = user?.role?.toLowerCase() || 'supervisor';

  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mock data - Replace with real API call later
  useEffect(() => {
    const mockData = [
      { 
        id: 1, 
        name: "John Mutua", 
        role: "guard", 
        accountStatus: "active", 
        siteId: "SITE-001", 
        shiftStart: "2026-04-01 06:30", 
        shiftEnd: null 
      },
      { 
        id: 2, 
        name: "Mary Wambui", 
        role: "guard", 
        accountStatus: "active", 
        siteId: "SITE-002", 
        shiftStart: "2026-04-01 07:00", 
        shiftEnd: "2026-04-01 15:00" 
      },
      { 
        id: 3, 
        name: "Peter Kamau", 
        role: "supervisor", 
        accountStatus: "active", 
        siteId: null, 
        shiftStart: null, 
        shiftEnd: null 
      },
      { 
        id: 4, 
        name: "Jane Njeri", 
        role: "receptionist", 
        accountStatus: "inactive", 
        siteId: null, 
        shiftStart: null, 
        shiftEnd: null 
      },
      { 
        id: 5, 
        name: "David Omondi", 
        role: "guard", 
        accountStatus: "active", 
        siteId: "SITE-001", 
        shiftStart: null, 
        shiftEnd: null 
      },
    ];

    setUsers(mockData);
    setLoading(false);
  }, []);

  // Filter users based on current user's role
  const filteredUsers = users
    .filter((u) => 
      u.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter((u) => {
      if (currentRole === 'supervisor') {
        return u.role === 'guard' && u.accountStatus === 'active';
      }
      if (['general_manager', 'director'].includes(currentRole)) {
        return true; // Director & GM can see everyone
      }
      return true; // Default: show all
    });

  const handleToggleStatus = (id) => {
    if (!['director', 'general_manager'].includes(currentRole)) return;
    
    setUsers(prev => prev.map(u => 
      u.id === id 
        ? { ...u, accountStatus: u.accountStatus === 'active' ? 'inactive' : 'active' } 
        : u
    ));
  };

  const handleDropUser = (id) => {
    if (!['director'].includes(currentRole)) return;
    
    if (window.confirm("Are you sure you want to permanently drop this user?")) {
      setUsers(prev => prev.filter(u => u.id !== id));
    }
  };

  const getStatusBadge = (user) => {
    if (user.accountStatus === 'inactive') {
      return <span className="px-3 py-1 text-xs font-medium text-red-700 bg-red-100 rounded-full">Inactive</span>;
    }
    if (user.shiftEnd) {
      return <span className="px-3 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">Off Shift</span>;
    }
    return <span className="px-3 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">On Duty</span>;
  };

  if (loading) {
    return <div className="p-10 text-lg text-center">Loading users...</div>;
  }

  return (
    <div className="p-6 mx-auto max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">
          User Management {currentRole === 'director' && '(Director View)'}
        </h1>
        
        {currentRole === 'director' && (
          <button className="flex items-center gap-2 px-6 py-3 font-medium bg-emerald-600 hover:bg-emerald-700 rounded-xl">
            <Plus size={20} />
            Add New User
          </button>
        )}
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full max-w-md px-5 py-3.5 bg-gray-900 border border-gray-700 rounded-2xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 outline-none"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-gray-900 border border-gray-700 rounded-3xl">
        <table className="min-w-full">
          <thead>
            <tr className="bg-gray-800 border-b border-gray-700">
              <th className="px-6 py-5 font-medium text-left">Name</th>
              {currentRole !== 'supervisor' && <th className="px-6 py-5 font-medium text-left">Role</th>}
              <th className="px-6 py-5 font-medium text-left">Site ID</th>
              <th className="px-6 py-5 font-medium text-left">Shift Start</th>
              <th className="px-6 py-5 font-medium text-left">Shift End</th>
              {currentRole !== 'supervisor' && <th className="px-6 py-5 font-medium text-left">Status</th>}
              {currentRole === 'director' && <th className="px-6 py-5 font-medium text-center">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-gray-800/70">
                  <td className="px-6 py-5 font-medium">{u.name}</td>
                  {currentRole !== 'supervisor' && (
                    <td className="px-6 py-5 capitalize">{u.role}</td>
                  )}
                  <td className="px-6 py-5">{u.siteId || '—'}</td>
                  <td className="px-6 py-5">{u.shiftStart || '—'}</td>
                  <td className="px-6 py-5">{u.shiftEnd || '—'}</td>
                  
                  {currentRole !== 'supervisor' && (
                    <td className="px-6 py-5">
                      {getStatusBadge(u)}
                    </td>
                  )}

                  {currentRole === 'director' && (
                    <td className="px-6 py-5 space-x-3 text-center">
                      <button
                        onClick={() => handleToggleStatus(u.id)}
                        className="px-4 py-2 text-xs transition-colors bg-yellow-600 rounded-lg hover:bg-yellow-700"
                      >
                        Toggle Status
                      </button>
                      <button
                        onClick={() => handleDropUser(u.id)}
                        className="px-4 py-2 text-xs transition-colors bg-red-600 rounded-lg hover:bg-red-700"
                      >
                        <Trash2 size={16} className="inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={currentRole === 'director' ? 7 : 6} className="px-6 py-16 text-center text-gray-400">
                  No users found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UserList;