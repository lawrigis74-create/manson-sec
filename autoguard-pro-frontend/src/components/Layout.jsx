// src/components/Layout.jsx

import React from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LogOut, Shield, Users, MapPin, Clock, DollarSign, 
  UserCheck, Badge, LogIn, Globe, ArchiveRestoreIcon, 
  UserCircle, Clipboard, AlertCircle, 
  MessageCircle,
  Clock10Icon,
  TowerControl,
  ChessQueen,
  Settings,
  Coins
} from 'lucide-react';
import Message from '../pages/message';
import ControlRoom from '../pages/ControlRoom';
import { FaMoneyBills, FaPaypal, FaRestroom } from 'react-icons/fa6';
import Payroll from '../pages/payroll';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role?.toLowerCase() || '';

const menuItems = [
  { label: 'Dashboard', path: '/dashboard', icon: Shield },
  { label: 'User Management', path: '/user-list', icon: Users, show: ['director', 'admin'].includes(role) },
  { label: 'Clients', path: '/Clients', icon: Users, show: ['general_manager', 'director', 'admin'].includes(role) },
  //{ label: 'ClientsList', path: '/clientsList', icon: Users, show: ['general_manager', 'director', 'admin'].includes(role) },
  //{ label: 'ClientPortal', path: '/ClientPortal', icon: Users, show: ['general_manager', 'director', 'admin'].includes(role) },
  { label: 'Staff Advances', path: '/advance', icon: DollarSign },
  { label: 'Shift Management', path: '/shift-roster', icon: Clock, show: ['guard', 'supervisor', 'hr', 'receptionist', 'general_manager'].includes(role) },
  { label: 'Live Tracking', path: '/geolocation', icon: MapPin },
  { label: 'Reports', path: '/Report', icon: Clipboard },
  { label: 'Messages', path: '/message', icon: MessageCircle },
  { label: 'GuardClock', path: '/guardclock', icon: Clock10Icon, show: ['guard', 'director'].includes(role) },
  { label: 'ChequeRecorder', path: '/ChequeRecorder', icon: ChessQueen, show: ['accountant', 'receptionist','director'].includes(role) },
  { label: 'Payroll', path: '/payroll', icon: DollarSign, show: ['accountant','general_manager', 'director'].includes(role) },
  { label: 'Daily Activity Report', path: '/daily-activity-report', icon: ArchiveRestoreIcon },
  { label: 'Badge Generation', path: '/badge-generation', icon: Badge, show: role === 'receptionist' },
  { label: 'Register', path: '/guard-register', icon: Badge, show: role === 'hr' },
  { label: 'GuardPatrol', path: '/GuardPatrol', icon: Badge, show: role === 'hr' },
  { label: 'admindash', path: '//pages/dashboard/AdminDashboard', icon: Badge, show: ['admin', 'director', 'accountant'].includes(role) },
  { label: 'UserList', path: '/UserList', icon: Badge, show: role === 'director' },
  { label: 'ControlRoom', path: '/ControlRoom', icon: TowerControl, show: ['general_manager', 'supervisor','director'].includes(role) },
  { label: 'Visitor Check-in', path: '/visitor-checkin', icon: LogIn, show: role === 'receptionist' },
  { label: 'Incident', path: '/incidents', icon: AlertCircle },
  { label: 'Support', path: '/support', icon: UserCircle },
  { label: 'Profile', path: '/profile', icon: UserCheck },
  { label: 'Settings', path: '/Settings', icon: Settings },
  //{ label: 'AutoMasterPayroll', path: '/AutoMasterPayroll', icon: Coins  show: role === 'director' },
  { label: 'AutoMasterPayroll', path: '/AutoMasterPayroll', icon: LogIn, show: role === 'director' },

  
  
  { label: 'HR Dashboard', path: '/hr-dashboard', icon: Users, show: role === 'hr' },
  { label: 'Admin Tickets', path: '/admin-tickets', icon: Users, show: ['director', 'admin'].includes(role) },
].filter(item => item.show !== false);

  const isActive = (path) => location.pathname === path;

  return (
    <div className="flex min-h-screen text-white bg-gray-950">
      {/* Fixed Sidebar */}
      <div className="fixed z-50 flex flex-col w-64 h-screen bg-gray-900 border-r border-gray-800">
        
        {/* Logo */}
        <div className="flex items-center gap-3 p-6 border-b border-gray-800">
          <Shield className="w-8 h-8 text-emerald-500" />
          <div className="text-2xl font-bold tracking-tight">AutoGuard Pro</div>
        </div>

        {/* User Info */}
        <div className="p-6 border-b border-gray-800">
          <p className="text-xs text-gray-400">Welcome back</p>
          <p className="text-lg font-semibold">{user?.first_name || user?.name || 'User'}</p>
          <p className="text-sm capitalize text-emerald-400">{role}</p>
        </div>

        {/* Menu Items */}
        <div className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl text-left text-sm font-medium transition-all
                  ${active 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30' 
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
              >
                <item.icon size={20} className={active ? "text-white" : "text-gray-400"} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Logout */}
        <div className="p-4 border-t border-gray-800">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl text-red-400 hover:bg-red-900/30 transition-all"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 ml-64">
        <Outlet />     {/* This must render the page */}
      </div>
    </div>
  );
};

export default Layout;