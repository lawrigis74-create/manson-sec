import React from 'react';
import { useAuth } from '../context/AuthContext';

// Import the specific dashboard components shown in image_9fb79f.png
import AdminDashboard from '../components/Dashboard/AdminDashboard';
import ManagerDashboard from '../components/Dashboard/ManagerDashboard';
import GuardDashboard from '../components/Dashboard/GuardDashboard';
import DirectorDashboard from '../components/Dashboard/DirectorDashboard';
import AccountantDashboard from '../components/Dashboard/AccountantDashboard';
import HRDashboard from '../components/Dashboard/HRDashboard';
import SupervisorDashboard from '../components/Dashboard/SupervisorDashboard';
import ReceptionistDashboard from '../components/Dashboard/ReceptionistDashboard';
import ClientDashboard from '../components/Dashboard/ClientDashboard';
import StoreKeeperDashboard from '../components/Dashboard/StoreKeeperDashboard';

const Dashboard = () => {
  const { user } = useAuth();

  // Normalize the role string from your users table
  const role = user?.role?.toLowerCase() || '';

  // Match the role string to the component
  const renderRoleDashboard = () => {
    switch (role) {
      case 'admin':
        return <AdminDashboard />;
      case 'Operational Manager':
        return <ManagerDashboard />;
      case 'general manager','Operational Manager': // Mapping variations to the same dashboard
        return <ManagerDashboard />;
      case 'director':
        return <DirectorDashboard />;
      case 'guard':
        return <GuardDashboard />;
      case 'hr':
        return <HRDashboard />;
      case 'supervisor':
        return <SupervisorDashboard />;
      case 'accountant':
        return <AccountantDashboard />;
      case 'receptionist':
        return <ReceptionistDashboard />;
      case 'client':
        return <ClientDashboard />;
      case 'storekeeper':
      case 'store keeper':
        return <StoreKeeperDashboard />;
      default:
        return (
          <div className="flex flex-col items-center justify-center h-64 bg-[#f6f8f7]   border border-green-800 rounded-2xl">
            <h2 className="text-xl font-semibold text-white">Dashboard Not Assigned</h2>
            <p className="text-gray-400">Please contact the administrator for role assignment.</p>
          </div>
        );
    }
  };

  return (
    <div className="duration-500 animate-in fade-in">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-green-800  bg-[#f6f8f7]  capitalize">{role} Control Center</h1>
        <p className="text-green-400 bg-[#f6f8f7]  ">Real-time overview of Manson Security operations.</p>
      </header>

      {/* This renders the specific role component inside your Layout's Outlet */}
      {renderRoleDashboard()}
    </div>
  );
};

export default Dashboard;