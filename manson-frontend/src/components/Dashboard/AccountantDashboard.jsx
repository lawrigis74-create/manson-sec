// src/components/Dashboard/AccountantDashboard.jsx
import React from 'react';
import KpiCard from './widgets/KpiCard';

const AccountantDashboard = ({ user }) => {
  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <h1 className="mb-2 text-3xl font-bold">Finance Dashboard</h1>
      <p className="mb-8 text-gray-600">Accounts • Invoicing • Payroll</p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <KpiCard title="Revenue Collected" value="KSh 6.8M" change={15} icon="💰" color="green" />
        <KpiCard title="Outstanding Invoices" value="KSh 2.1M" icon="📄" color="amber" />
        <KpiCard title="Payroll This Month" value="KSh 4.9M" icon="👷" />
        <KpiCard title="Active Contracts" value="47" change={3} icon="📋" color="blue" />
      </div>

      <div className="p-6 mt-8 bg-white shadow-sm rounded-2xl">
        <h3 className="mb-4 font-semibold">Financial Overview</h3>
        <div className="flex items-center justify-center bg-gray-100 h-80 rounded-xl">
          Revenue Trend Chart (Recharts recommended)
        </div>
      </div>
    </div>
  );
};

export default AccountantDashboard;