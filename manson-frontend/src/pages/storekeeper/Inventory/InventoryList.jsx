import React, { useState } from 'react';
import { Search, Plus, Eye } from 'lucide-react';

const InventoryList = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const inventory = [
    { id: 1, name: "Walkie-Talkie HT-500", category: "Communication", qty: 87, minStock: 30, status: "Good" },
    { id: 2, name: "Security Uniform Shirt", category: "Uniform", qty: 12, minStock: 50, status: "Low" },
    { id: 3, name: "LED Flashlight", category: "Equipment", qty: 145, minStock: 40, status: "Good" },
    { id: 4, name: "Baton Stick", category: "Weapon", qty: 65, minStock: 25, status: "Good" },
  ];

  return (
    <div className="bg-[#f6f8f7]">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-green-800">Inventory</h1>
        <button 
          className="flex items-center gap-2 px-5 py-3 text-white bg-green-800 rounded-xl hover:bg-green-700"
        >
          <Plus className="w-5 h-5" /> Add New Item
        </button>
      </div>

      <div className="p-6 bg-white shadow-sm rounded-2xl">
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 text-green-600" />
            <input
              type="text"
              placeholder="Search inventory..."
              className="w-full py-3 border border-gray-200 pl-11 bg-gray-50 rounded-xl focus:outline-none focus:border-green-800"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-green-700 border-b">
                <th className="py-4 text-left">Item Name</th>
                <th className="py-4 text-left">Category</th>
                <th className="py-4 text-center">Current Stock</th>
                <th className="py-4 text-center">Min Stock</th>
                <th className="py-4 text-center">Status</th>
                <th className="py-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="text-green-800">
              {inventory.map(item => (
                <tr key={item.id} className="border-b hover:bg-green-50">
                  <td className="py-4 font-medium">{item.name}</td>
                  <td className="py-4 text-green-700">{item.category}</td>
                  <td className="py-4 font-semibold text-center">{item.qty}</td>
                  <td className="py-4 text-center">{item.minStock}</td>
                  <td className="py-4 text-center">
                    <span className={`px-4 py-1 rounded-full text-xs font-medium ${item.status === "Low" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-4 text-center">
                    <button className="text-green-800 hover:text-green-600">
                      <Eye className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default InventoryList;