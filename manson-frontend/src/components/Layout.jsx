// src/components/Layout.jsx
import React from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LogOut, Shield, Users, MapPin, Clock, DollarSign, 
  UserCheck, Badge, LogIn, Globe, ArchiveRestore, 
  UserCircle, Clipboard, AlertCircle, MessageCircle,
  Clock10, TowerControl, Settings, Coins, TicketCheck, 
  UserPlus, Crown, 
  AlarmCheckIcon, Table,
  EqualApproximatelyIcon,
} from 'lucide-react';
import { FaGlobe } from 'react-icons/fa6';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role?.toLowerCase() || '';

  // ✅ ALL paths must exactly match the routes defined in App.jsx (lowercase, hyphenated)
  const menuItems = [
    { label: 'Dashboard', path: '/dashboard', icon: Shield },

    // Guard Daily Operations
    { label: 'Guard Clock-In',  path: '/guardclock',   icon: Clock10,   show: role === 'guard' },
    { label: 'Guard Patrol',    path: '/guardpatrol',  icon: UserCheck, show: role === 'guard' },
    { label: 'QR Scanner',      path: '/qr-scanner',   icon: Globe,     show: role === 'guard' },
    { label: 'Submit OB Report',path: '/ob',           icon: Globe,     show: role === 'guard' },
    { label: 'My Leave',        path: '/leaves-page',  icon: MessageCircle, show: role === 'guard' },
    { label: 'My Shift',        path: '/my-shift',     icon: Clock,     show: role === 'guard' },

    // clients
    { label: 'File Complaint8',  path: '/ComplaintForm',    icon: AlertCircle, show: role === 'client' },

    // Supervisor
    { label: 'Guard Checklist',   path: `/guard-checklist/PATROL-${Date.now().toString().slice(-6)}`, icon: Globe, show: role === 'supervisor' },
    { label: 'Supervisor Patrol', path: '/supervisor-patrol', icon: TowerControl, show: role === 'supervisor' },
    { label: 'Shift Management',  path: '/shift-roster', icon: Clock, show: ['supervisor', 'general_manager'].includes(role) },
    { label: 'Complaints View',   path: '/SupervisorComplaintsView', icon: AlertCircle, show: role === 'supervisor' },

    // Operations
    { label: 'Live Tracking',      path: '/geolocation',        icon: MapPin },
    { label: 'Personnel Tracking', path: '/personnel-tracking', icon: Users,  show: role === 'admin' },
    { label: 'Assign Staff',       path: '/assign-page',        icon: Users,  show: ['admin', 'director', 'hr'].includes(role) },

    // Applications & Approvals
    { label: 'Guard Application',      path: '/guard-application-form',   icon: UserPlus, show: role === 'client' },
    { label: 'Guard Applications View',path: '/guard-applications-view',  icon: Users,    show: ['admin', 'director', 'hr'].includes(role) },
    { label: 'Admin Applications',     path: '/admin-applications',       icon: Users,    show: ['admin', 'director', 'hr'].includes(role) },
    { label: 'Pending Approvals',      path: '/hr-approvals',             icon: UserPlus, show: ['hr', 'admin', 'director'].includes(role) },
    { label: 'Leave Approvals',        path: '/leave-approvals',          icon: EqualApproximatelyIcon, show: ['hr', 'admin', 'director'].includes(role) },

    // Visitor & Security
    { label: 'Visitor Check-in', path: '/visitor-checkin', icon: LogIn,  show: role === 'receptionist' },
    { label: 'Visitor Badges',   path: '/visitor-badges',  icon: Badge,  show: ['receptionist', 'admin', 'director'].includes(role) },
    { label: 'Badge Generation', path: '/badge-generation',icon: Badge,  show: role === 'receptionist' },
    //{ label: 'Visitor Table',    path: '/visitor-table',   icon: Table,  show: ['client', 'guard', 'admin', 'director'].includes(role) },
    { label: 'Visitors',         path: '/visitors',        icon: Users,  show: ['client', 'guard', 'admin', 'director'].includes(role) },

    // Reports
    { label: 'Report Page', path: '/report-page', icon: Clipboard, show: ['director', 'admin'].includes(role) },

    // Management & Admin
    { label: 'Clients',             path: '/clients',             icon: Users,  show: ['general_manager', 'director', 'admin'].includes(role) },
    { label: 'Contract Management', path: '/contract-management', icon: Crown,  show: ['director', 'admin'].includes(role) },
    { label: 'User Management',     path: '/user-list',           icon: Users,  show: ['director', 'admin'].includes(role) },
    { label: 'Incident Management', path: '/incident-management', icon: AlertCircle, show: role === 'director' },
    { label: 'Incidents',           path: '/incidents',           icon: AlertCircle },
    { label: 'Staff Advances',      path: '/advance',             icon: DollarSign, show: ['director', 'admin', 'hr','supervisor','guard','receptionist'].includes(role) },
    //{ label: 'Auto Master Payroll', path: '/auto-master-payroll', icon: Coins,  show: role === 'director' },
    { label: 'Guards List',         path: '/guards-list',         icon: Users,  show: ['admin', 'director', 'supervisor'].includes(role) },

    // HR & Registration
    { label: 'Register', path: '/guard-register', icon: Badge,      show: role === 'hr' },
    { label: 'Signup',   path: '/signup',          icon: TicketCheck,show: role === 'admin' },

    // Support & Profile
    { label: 'Support',       path: '/support',       icon: MessageCircle },
    { label: 'Admin Tickets', path: '/admin-tickets', icon: Users, show: ['director', 'admin'].includes(role) },
    { label: 'Profile',       path: '/profile',       icon: UserCircle },
    { label: 'Settings',      path: '/settings',      icon: Settings },
  ].filter(item => item.show !== false);

  const isActive = (path) => location.pathname === path;

  const handleLogout = async () => {
    try {
      await logout();
      localStorage.removeItem('token');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f6f8f7]">
      {/* Sidebar */}
      <div className="fixed z-50 flex flex-col h-screen bg-white border-r border-green-100 shadow-sm w-72">

        {/* Logo Header */}
        <div className="flex items-center gap-3 p-6 border-b border-green-100">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Manson Security Logo" className="w-auto h-16" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-green-900">Manson Security</h1>
            <p className="-mt-1 text-xs text-green-600">Management System</p>
          </div>
        </div>

        {/* User Info */}
        <div className="p-6 border-b border-green-100">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center bg-green-100 w-11 h-11 rounded-2xl">
              <UserCircle className="w-6 h-6 text-green-700" />
            </div>
            <div>
              <p className="font-semibold text-green-900">
                {user?.first_name || user?.surname
                  ? `${user?.first_name || ''} ${user?.surname || ''}`.trim()
                  : 'Staff Member'}
              </p>
              <p className="text-sm text-green-600 capitalize">{role}</p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl text-left text-sm font-medium transition-all
                  ${active
                    ? 'bg-green-700 text-white shadow-md'
                    : 'text-green-700 hover:bg-green-50'
                  }`}
              >
                <Icon size={20} className={active ? 'text-white' : ''} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Logout */}
        <div className="p-4 mt-auto border-t border-green-100">
          <button
            onClick={handleLogout}
            className="flex items-center w-full gap-3 px-5 py-4 font-medium text-red-600 transition-all rounded-2xl hover:bg-red-50 active:bg-red-100"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 ml-72">
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
