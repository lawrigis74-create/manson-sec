import React, { useState, useEffect } from 'react';
import { 
  Clock, ShieldCheck, AlertTriangle, MapPin, 
  FileText, UserCheck 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';

const GuardDashboard = () => {
  const { user, token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [currentShift, setCurrentShift] = useState(null);
  const [todayStats, setTodayStats] = useState({
    clockedIn: false,
    hoursWorked: 0,
    incidentsReported: 0,
    patrolsCompleted: 0,
  });

  const [recentActivity, setRecentActivity] = useState([]);
// Fetch Guard Dashboard Data
  useEffect(() => {
    const fetchGuardData = async () => {
      if (!token) {
        setError("Authentication required");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const headers = { Authorization: `Bearer ${token}` };

        // Fetch all required data in parallel
        const [shiftRes, incidentsRes, patrolRes] = await Promise.all([
          axios.get('/api/shifts', { headers }).catch(() => null),
          axios.get('/api/incidents/recent?limit=5', { headers }).catch(() => null),
          axios.get('/api/patrols', { headers }).catch(() => null)
        ]);

        // 1. Process Shift & Calculate Real-time Hours
        if (shiftRes?.data) {
          const shiftData = Array.isArray(shiftRes.data) ? shiftRes.data[0] : shiftRes.data;
          setCurrentShift(shiftData);

          // Calculate hours elapsed since clock-in if shift is active
          let displayHours = parseFloat(shiftData?.hours_worked) || 0;
          
          if (shiftData?.clock_in_time && !shiftData?.clock_out_time) {
            const startTime = new Date(shiftData.clock_in_time);
            const now = new Date();
            // Calculate difference in hours
            const diffInMs = Math.abs(now - startTime);
            displayHours = diffInMs / (1000 * 60 * 60); 
          }

          setTodayStats(prev => ({
            ...prev,
            clockedIn: !!shiftData, // true if shift exists
            hoursWorked: displayHours.toFixed(1)
          }));
        }

        // 2. Process Incidents
        if (incidentsRes?.data) {
          const activity = Array.isArray(incidentsRes.data) ? incidentsRes.data : [];
          setRecentActivity(activity);
          setTodayStats(prev => ({ 
            ...prev, 
            incidentsReported: activity.length 
          }));
        }

        // 3. Process Patrols
        if (patrolRes?.data) {
          const patrols = Array.isArray(patrolRes.data) ? patrolRes.data : [];
          setTodayStats(prev => ({
            ...prev,
            patrolsCompleted: patrols.length
          }));
        }

      } catch (err) {
        console.error("Dashboard refresh error:", err);
        setError("Failed to sync dashboard stats.");
      } finally {
        setLoading(false);
      }
    };

    fetchGuardData();
  }, [token]);

  const quickActions = [
    { label: "Clock In / Out", icon: Clock, path: "/guardclock" },
    { label: "Submit OB Report", icon: FileText, path: "/Ob" },
    { label: "Report Incident", icon: AlertTriangle, path: "/incidents" },
    { label: "Live Tracking", icon: MapPin, path: "/geolocation" },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800">
      <div className="p-6 mx-auto max-w-7xl md:p-8">
        
        {/* Header */}
        <div className="flex flex-col justify-between mb-10 md:flex-row md:items-center">
          <div>
            <h1 className="text-4xl font-bold text-green-800">Guard Dashboard</h1>
            <p className="mt-2 text-lg text-green-700">
              Welcome back, {user?.first_name || user?.full_name || 'Guard'} • {new Date().toLocaleDateString('en-GB')}
            </p>
          </div>

          <button
            onClick={() => window.location.href = '/guardclock'}
            className="flex items-center gap-3 px-8 py-4 mt-4 font-semibold text-white transition-all bg-green-700 shadow-lg md:mt-0 hover:bg-green-800 rounded-2xl shadow-green-700/30"
          >
            <Clock size={22} />
            Clock {todayStats.clockedIn ? 'Out' : 'In'}
          </button>
        </div>

        {error && (
          <div className="px-6 py-4 mb-8 text-red-700 border border-red-200 bg-red-50 rounded-2xl">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-6 mb-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Status Card */}
          <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Status</p>
                <p className={`text-3xl font-bold mt-3 ${todayStats.clockedIn ? 'text-green-700' : 'text-gray-400'}`}>
                  {todayStats.clockedIn ? 'ON DUTY' : 'OFF DUTY'}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-2xl">
                <UserCheck size={32} className="text-green-700" />
              </div>
            </div>
          </div>

          {/* Hours Card */}
          <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Hours Today</p>
                <p className="mt-3 text-5xl font-bold text-green-800">{todayStats.hoursWorked}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-2xl">
                <Clock size={32} className="text-green-700" />
              </div>
            </div>
          </div>

          {/* Incidents Card */}
          <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Incidents Reported</p>
                <p className="mt-3 text-5xl font-bold text-green-800">{todayStats.incidentsReported}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-2xl">
                <AlertTriangle size={32} className="text-red-600" />
              </div>
            </div>
          </div>

          {/* Patrols Card */}
          <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Patrols Completed</p>
                <p className="mt-3 text-5xl font-bold text-green-800">{todayStats.patrolsCompleted}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-2xl">
                <ShieldCheck size={32} className="text-green-700" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Current Shift Section */}
          <div className="p-6 bg-white border border-green-100 shadow-sm lg:col-span-7 rounded-3xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-800">
              <Clock className="text-green-700" /> Current Shift
            </h2>

            {loading ? (
              <div className="py-20 text-center text-green-600">Loading shift information...</div>
            ) : currentShift ? (
              <div className="bg-[#f8faf8] p-6 rounded-2xl">
                <p className="text-xl font-medium">
                  {currentShift?.post || 'Assigned Post'}
                </p>
                <p className="mt-3 text-green-600">
                  {currentShift?.startTime || 'Today'} — {currentShift?.endTime || 'Ongoing'}
                </p>
                <div className="mt-4 inline-block px-5 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                  Active Duty
                </div>
              </div>
            ) : (
              <div className="py-20 text-center text-green-600 border-2 border-green-100 border-dashed rounded-2xl">
                No active shift • Clock in to begin duty
              </div>
            )}
          </div>

          {/* Recent Activity Section */}
          <div className="p-6 bg-white border border-green-100 shadow-sm lg:col-span-5 rounded-3xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-800">
              <AlertTriangle className="text-red-600" /> Recent Activity
            </h2>
            
            {loading ? (
              <div className="py-20 text-center text-green-600">Loading recent activity...</div>
            ) : recentActivity.length > 0 ? (
              <div className="space-y-4">
                {recentActivity.map((item, idx) => (
                  <div key={idx} className="p-4 bg-[#f8faf8] rounded-2xl border-l-4 border-red-500">
                    <p className="font-medium text-green-800">{item.type || item.title || 'Activity Logged'}</p>
                    <p className="mt-1 text-sm text-green-600">{item.location || 'Site Location'}</p>
                    <p className="mt-2 text-xs text-green-500">{item.time || new Date(item.created_at).toLocaleTimeString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center text-green-600 border-2 border-green-100 border-dashed rounded-2xl">
                No recent activity
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions Section */}
        <div className="mt-12">
          <h2 className="mb-6 text-2xl font-semibold text-green-800">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {quickActions.map((action, i) => (
              <button
                key={i}
                onClick={() => window.location.href = action.path}
                className="p-6 text-left transition-all bg-white border border-green-100 group hover:border-green-300 rounded-3xl hover:shadow-md"
              >
                <div className="flex items-center justify-center mb-5 transition-transform bg-green-100 w-14 h-14 rounded-2xl group-hover:scale-110">
                  <action.icon size={32} className="text-green-700" />
                </div>
                <p className="text-lg font-semibold text-green-800">{action.label}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuardDashboard;