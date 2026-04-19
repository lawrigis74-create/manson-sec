// src/pages/ShiftRoster.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Plus, Users, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const allowedRoles = ['general_manager', 'supervisor', 'director']; // normalized to lowercase

const ShiftRoster = () => {
  const { user, isLoading, isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const [shifts, setShifts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ 
    site_id: '', 
    shift_date: '', 
    start_time: '06:30', 
    end_time: '18:30' 
  });
  const [selectedShift, setSelectedShift] = useState(null);

  // Auth & Role Check
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 border-yellow-500 rounded-full border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading roster...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-3xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold">Please Log In</h2>
          <button 
            onClick={() => navigate('/login')} 
            className="px-8 py-4 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role?.toLowerCase())) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-3xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold">Access Denied</h2>
          <p className="mb-8 text-gray-400">
            Only General Manager, Supervisor & Director can access the Shift Roster.
          </p>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-8 py-4 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Load shifts
  useEffect(() => {
    const fetchShifts = async () => {
      try {
        const res = await axios.get('http://localhost:5001/api/shifts', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setShifts(res.data || []);
      } catch (err) {
        console.error("Failed to fetch shifts:", err);
      }
    };

    fetchShifts();
  }, [token]);

  const createShift = async (e) => {
    e.preventDefault();
    if (!form.site_id || !form.shift_date) {
      alert("Please select site and date");
      return;
    }

    try {
      await axios.post('http://localhost:5001/api/shifts', form, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Shift created successfully!');
      setShowForm(false);
      setForm({ site_id: '', shift_date: '', start_time: '06:30', end_time: '18:30' });
      // Refresh list
      window.location.reload();
    } catch (err) {
      alert('Failed to create shift');
      console.error(err);
    }
  };

  const assignGuard = async (shift_id, user_id = 5) => {  // demo user_id
    try {
      await axios.post('http://localhost:5001/api/assign-shift', { 
        shift_id, 
        user_id 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Guard assigned successfully!');
      window.location.reload();
    } catch (err) {
      alert('Failed to assign guard');
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen p-8 text-white bg-gray-950">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4 text-4xl font-bold">
            <Calendar className="w-10 h-10 text-yellow-400" />
            Shift Roster
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-3 px-8 py-4 font-medium transition-all bg-yellow-600 hover:bg-yellow-700 rounded-2xl"
          >
            <Plus size={24} /> New Shift
          </button>
        </div>

        {/* Create Shift Form */}
        {showForm && (
          <form onSubmit={createShift} className="p-8 mb-10 bg-gray-900 rounded-3xl">
            <h3 className="mb-6 text-2xl font-semibold">Create New Shift</h3>
            
            <select
              value={form.site_id}
              onChange={e => setForm({ ...form, site_id: e.target.value })}
              className="w-full p-4 mb-4 text-white bg-gray-800 rounded-xl"
              required
            >
              <option value="">Select Client Site</option>
              <option value="1">Test Client Site (ID 1)</option>
              {/* Add real sites when backend is ready */}
            </select>

            <input 
              type="date" 
              value={form.shift_date} 
              onChange={e => setForm({ ...form, shift_date: e.target.value })} 
              className="w-full p-4 mb-4 bg-gray-800 rounded-xl" 
              required 
            />

            <div className="grid grid-cols-2 gap-4">
              <input 
                type="time" 
                value={form.start_time} 
                onChange={e => setForm({ ...form, start_time: e.target.value })} 
                className="p-4 bg-gray-800 rounded-xl" 
              />
              <input 
                type="time" 
                value={form.end_time} 
                onChange={e => setForm({ ...form, end_time: e.target.value })} 
                className="p-4 bg-gray-800 rounded-xl" 
              />
            </div>

            <button 
              type="submit" 
              className="w-full py-5 mt-6 text-lg font-bold bg-green-600 hover:bg-green-700 rounded-2xl"
            >
              Create Shift
            </button>
          </form>
        )}

        {/* Shifts List */}
        <div className="grid gap-6">
          {shifts.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-gray-900 rounded-3xl">
              No shifts found. Create a new shift above.
            </div>
          ) : (
            shifts.map(shift => (
              <div key={shift.shift_id} className="p-8 bg-gray-900 rounded-3xl">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-2xl font-bold">{shift.client_name || 'Client Site'}</h3>
                    <p className="mt-1 text-gray-400">
                      {shift.shift_date} • {shift.start_time} – {shift.end_time}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="inline-block px-4 py-1 text-sm text-blue-300 bg-blue-900 rounded-full">
                      {shift.assigned_guards ? shift.assigned_guards.split(',').length : 0} Guards Assigned
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedShift(shift)}
                  className="flex items-center gap-3 px-8 py-4 mt-6 font-medium bg-blue-600 hover:bg-blue-700 rounded-2xl"
                >
                  <Users size={20} /> Assign Guard
                </button>
              </div>
            ))
          )}
        </div>

        {/* Assign Guard Modal (Simple Demo) */}
        {selectedShift && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
            <div className="w-full max-w-md p-8 bg-gray-900 rounded-3xl">
              <h3 className="mb-2 text-2xl font-bold">Assign Guard</h3>
              <p className="mb-6 text-gray-400">
                {selectedShift.client_name} — {selectedShift.shift_date}
              </p>

              <button
                onClick={() => assignGuard(selectedShift.shift_id, 5)} // Demo guard ID
                className="w-full py-5 mb-4 font-bold bg-green-600 hover:bg-green-700 rounded-2xl"
              >
                Assign Test Guard (ID 5)
              </button>

              <button 
                onClick={() => setSelectedShift(null)} 
                className="w-full py-4 text-gray-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShiftRoster;