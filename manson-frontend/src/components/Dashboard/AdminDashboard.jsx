// src/components/Dashboard/AdminDashboard.jsx
import React from 'react';
import KpiCard from './widgets/KpiCard';

const AdminDashboard = ({ user }) => {
  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <h1 className="mb-2 text-3xl font-bold">System Administration</h1>
      <p className="mb-8 text-gray-600">Users • Security • System Health</p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <KpiCard title="Active Users" value="89" icon="👤" color="green" />
        <KpiCard title="Total Roles" value="12" icon="🔑" />
        <KpiCard title="System Uptime" value="99.8%" icon="🟢" color="green" />
        <KpiCard title="Pending Audits" value="3" icon="📋" color="amber" />
      </div>

      <div className="p-6 mt-8 bg-white shadow-sm rounded-2xl">
        <h3 className="mb-4 font-semibold">Recent System Activity</h3>
        <div className="space-y-3 text-sm">
          <p>✅ Database backup completed successfully</p>
          <p>🔐 New user role permissions updated</p>
          <p>📊 Guard attendance sync completed</p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;