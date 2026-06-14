import React from 'react';
import { AlertTriangle, Package } from 'lucide-react';

const LowStockAlert = () => {
  const lowStockItems = [
    { id: 1, name: "Security Uniform Shirt", current: 12, min: 50, category: "Uniform" },
    { id: 2, name: "Rechargeable Batteries AA", current: 8, min: 40, category: "Accessories" },
    { id: 3, name: "Incident Report Book", current: 5, min: 30, category: "Stationery" },
    { id: 4, name: "Raincoat", current: 18, min: 35, category: "Uniform" },
  ];

  return (
    <div className="bg-[#f6f8f7]">
      <div className="flex items-center gap-3 mb-8">
        <AlertTriangle className="w-8 h-8 text-red-600" />
        <div>
          <h1 className="text-3xl font-bold text-green-800">Low Stock Alerts</h1>
          <p className="text-green-700">Items that need immediate attention</p>
        </div>
      </div>

      <div className="p-6 bg-white shadow-sm rounded-2xl">
        <div className="grid gap-4">
          {lowStockItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-5 border border-red-100 bg-red-50 rounded-xl">
              <div className="flex items-center gap-4">
                <Package className="w-10 h-10 text-red-600" />
                <div>
                  <h3 className="font-semibold text-green-800">{item.name}</h3>
                  <p className="text-sm text-green-600">{item.category}</p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-3xl font-bold text-red-600">{item.current}</p>
                <p className="text-sm text-green-700">Current Stock</p>
                <p className="mt-1 text-xs text-red-600">Minimum: {item.min}</p>
              </div>

              <button className="px-6 py-3 text-white bg-green-800 rounded-xl hover:bg-green-700">
                Reorder
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LowStockAlert;