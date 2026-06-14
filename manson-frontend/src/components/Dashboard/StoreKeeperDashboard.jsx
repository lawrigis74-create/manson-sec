// src/components/Dashboard/StoreKeeperDashboard.jsx
import React from 'react';
import KpiCard from './widgets/KpiCard';

const StoreKeeperDashboard = ({ user }) => {
  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <h1 className="mb-2 text-3xl font-bold">Inventory Management</h1>
      <p className="mb-8 text-gray-600">Stock • Assets • Supplies</p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <KpiCard title="Total Items" value="1,284" icon="📦" />
        <KpiCard title="Low Stock Items" value="23" icon="⚠️" color="red" />
        <KpiCard title="Items Issued Today" value="47" icon="📤" color="blue" />
        <KpiCard title="Pending Requisitions" value="9" icon="📋" color="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 mt-8 lg:grid-cols-2">
        <div className="p-6 bg-white shadow-sm rounded-2xl">
          <h3 className="mb-4 font-semibold">Critical Stock Alerts</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between"><span>Uniforms (Size M)</span><span className="text-red-600">Only 8 left</span></li>
            <li className="flex justify-between"><span>Torches</span><span className="text-red-600">Only 12 left</span></li>
          </ul>
        </div>
        <div className="p-6 bg-white shadow-sm rounded-2xl">
          <h3 className="mb-4 font-semibold">Recent Movements</h3>
        </div>
      </div>
    </div>
  );
};

export default StoreKeeperDashboard;