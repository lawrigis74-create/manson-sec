import React, { useState, useEffect, useCallback } from 'react';

const PersonnelTracking = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [personnel, setPersonnel] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('All');

  // Replace with your actual API endpoint
  const API_BASE_URL = '/api/personnel';   // Example: /api/personnel?date=2026-05-18

  const fetchPersonnel = useCallback(async (date) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}?date=${date}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error('Failed to fetch personnel data');

      const data = await response.json();
      setPersonnel(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError('Unable to load personnel data. Please try again.');
      setPersonnel([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPersonnel(selectedDate);
  }, [selectedDate, fetchPersonnel]);

  // Filter personnel
  const filteredPersonnel = personnel
    .filter(person => {
      const matchesSearch = 
        person.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        person.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        person.role?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFilter = filterRole === 'All' || person.role === filterRole;
      
      return matchesSearch && matchesFilter;
    });

  const roles = ['All', ...new Set(personnel.map(p => p.role))];

  const getRoleColor = (role) => {
    if (role?.toLowerCase().includes('supervisor') || role?.toLowerCase().includes('inspector')) {
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    }
    return 'bg-blue-100 text-blue-700 border-blue-200';
  };

  const handleRefresh = () => fetchPersonnel(selectedDate);

  return (
    <div className="min-h-screen p-8 bg-[#f6f8f7] text-green-800 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white border border-green-100 shadow-lg rounded-3xl overflow-hidden">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-green-800 to-green-700 text-white px-8 py-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Site Personnel Tracking</h1>
                <p className="text-green-100 mt-2">Real-time monitoring of guards and supervisors on duty</p>
              </div>

              <div className="flex items-center gap-4">
                <div>
                  <label className="block text-xs uppercase font-medium text-green-200 mb-1">Report Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-5 py-3 bg-white/10 border border-green-600 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-green-400 cursor-pointer"
                  />
                </div>
                <button
                  onClick={handleRefresh}
                  disabled={isLoading}
                  className="mt-6 px-6 py-3 bg-white/10 hover:bg-white/20 border border-green-600 rounded-2xl transition-all flex items-center gap-2"
                >
                  ↻ Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="px-8 py-5 border-b border-green-100 bg-green-50 flex flex-col sm:flex-row gap-4 items-center">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search by name, ID or role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500"
              />
              <span className="absolute left-4 top-3.5 text-green-400">🔍</span>
            </div>

            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-5 py-3 border border-green-200 rounded-2xl bg-white focus:outline-none focus:border-green-500 cursor-pointer"
            >
              {roles.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>

            <div className="text-sm font-medium text-green-700 whitespace-nowrap">
              {filteredPersonnel.length} Personnel
            </div>
          </div>

          {/* Content Area */}
          <div className="p-8">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-green-700">Loading personnel data...</p>
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <p className="text-red-600 font-medium text-lg">{error}</p>
                <button
                  onClick={handleRefresh}
                  className="mt-6 px-8 py-3 bg-green-700 text-white rounded-2xl hover:bg-green-800 transition"
                >
                  Try Again
                </button>
              </div>
            ) : filteredPersonnel.length === 0 ? (
              <div className="text-center py-20 text-green-700/60">
                <p className="text-2xl">No personnel found</p>
                <p className="mt-2">Try changing the date or search criteria</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredPersonnel.map((person) => (
                  <div
                    key={person.id}
                    className="bg-white border border-green-100 rounded-2xl overflow-hidden hover:shadow-md transition-all duration-200"
                  >
                    <div className={`px-6 py-2.5 text-xs font-bold uppercase tracking-wider ${
                      person.role?.toLowerCase().includes('supervisor') ? 'bg-emerald-600' : 'bg-blue-600'
                    } text-white`}>
                      {person.role || 'Staff'}
                    </div>

                    <div className="p-6 flex gap-5">
                      <div className="w-24 h-24 flex-shrink-0 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center overflow-hidden">
                        {person.photo ? (
                          <img src={person.photo} alt={person.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-4xl text-green-300">👤</span>
                        )}
                      </div>

                      <div className="space-y-3 flex-1">
                        <h3 className="font-bold text-xl text-green-900">{person.name}</h3>
                        
                        <div className="space-y-2 text-sm">
                          <p className="text-green-700">
                            <span className="font-medium text-green-600">ID:</span> {person.id}
                          </p>
                          <p className="text-green-700">
                            <span className="font-medium text-green-600">Shift:</span> {person.shift || 'Not Assigned'}
                          </p>
                          {person.contact && (
                            <p className="text-green-700">
                              <span className="font-medium text-green-600">Contact:</span> {person.contact}
                            </p>
                          )}
                          {person.zone && (
                            <p className="text-green-700">
                              <span className="font-medium text-green-600">Zone:</span> {person.zone}
                            </p>
                          )}
                          {person.unit && (
                            <p className="text-green-700">
                              <span className="font-medium text-green-600">Unit:</span> {person.unit}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-8 py-4 bg-green-50 border-t border-green-100 text-xs text-green-600 flex justify-between">
            <p>System Status: <span className="text-emerald-600 font-medium">Live</span></p>
            <p className="font-mono">Last updated: {new Date().toLocaleTimeString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonnelTracking;