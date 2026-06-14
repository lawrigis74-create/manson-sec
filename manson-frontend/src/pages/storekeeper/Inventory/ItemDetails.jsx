import React from 'react';
import { ArrowLeft, Edit3 } from 'lucide-react';

const ItemDetails = () => {
  const item = {
    id: 1,
    name: "Walkie-Talkie HT-500",
    category: "Communication",
    currentStock: 87,
    minStock: 30,
    unit: "pcs",
    lastReceived: "2026-05-02",
    lastIssued: "2026-05-07",
    description: "Long-range two-way radio with noise cancellation and 48-hour battery life."
  };

  return (
    <div className="bg-[#f6f8f7]">
      <div className="flex items-center gap-3 mb-8">
        <ArrowLeft className="w-6 h-6 text-green-800 cursor-pointer" />
        <h1 className="text-3xl font-bold text-green-800">Item Details</h1>
      </div>

      <div className="max-w-4xl p-8 bg-white shadow-sm rounded-2xl">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-green-800">{item.name}</h2>
            <p className="text-green-700">{item.category}</p>
          </div>
          <button className="flex items-center gap-2 px-6 py-3 text-white bg-green-800 rounded-xl hover:bg-green-700">
            <Edit3 className="w-5 h-5" /> Edit Item
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 mb-10 md:grid-cols-3">
          <div className="p-6 text-center bg-green-50 rounded-xl">
            <p className="text-sm text-green-700">Current Stock</p>
            <p className="mt-2 text-5xl font-bold text-green-800">{item.currentStock}</p>
          </div>
          <div className="p-6 text-center bg-orange-50 rounded-xl">
            <p className="text-sm text-orange-700">Minimum Stock</p>
            <p className="mt-2 text-5xl font-bold text-orange-600">{item.minStock}</p>
          </div>
          <div className="p-6 text-center bg-blue-50 rounded-xl">
            <p className="text-sm text-blue-700">Status</p>
            <p className="mt-3 text-2xl font-semibold text-green-800">Healthy</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="mb-2 font-semibold text-green-800">Description</h3>
            <p className="leading-relaxed text-green-700">{item.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm">
            <div>
              <p className="text-green-700">Last Received</p>
              <p className="font-medium text-green-800">{item.lastReceived}</p>
            </div>
            <div>
              <p className="text-green-700">Last Issued</p>
              <p className="font-medium text-green-800">{item.lastIssued}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemDetails;