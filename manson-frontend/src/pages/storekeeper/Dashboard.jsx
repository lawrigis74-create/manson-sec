import React from 'react';
import { Package, ArrowUpRight, ArrowDownLeft, AlertTriangle, Users } from 'lucide-react';

const Dashboard = () => {
  return (
    <div className="bg-[#f6f8f7] min-h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-green-800">Welcome back, John</h1>
        <p className="text-green-700">Here's what's happening in your store today</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 mb-10 md:grid-cols-2 lg:grid-cols-4">
        <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700">Total Items</p>
              <p className="mt-2 text-4xl font-bold text-green-800">248</p>
            </div>
            <Package className="w-12 h-12 text-green-800" />
          </div>
          <p className="mt-4 text-xs text-green-600">↑ 12% from last month</p>
        </div>

        <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700">Issued Today</p>
              <p className="mt-2 text-4xl font-bold text-green-800">18</p>
            </div>
            <ArrowUpRight className="w-12 h-12 text-green-800" />
          </div>
        </div>

        <div className="p-6 bg-white border border-gray-100 shadow-sm rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700">Received Today</p>
              <p className="mt-2 text-4xl font-bold text-green-800">7</p>
            </div>
            <ArrowDownLeft className="w-12 h-12 text-green-800" />
          </div>
        </div>

        <div className="p-6 bg-white border border-red-100 shadow-sm rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-700">Low Stock Items</p>
              <p className="mt-2 text-4xl font-bold text-red-600">9</p>
            </div>
            <AlertTriangle className="w-12 h-12 text-red-600" />
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="p-6 bg-white shadow-sm rounded-2xl">
        <h2 className="mb-4 text-xl font-semibold text-green-800">Recent Transactions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-green-700 border-b">
                <th className="py-4 text-left">Date</th>
                <th className="py-4 text-left">Item</th>
                <th className="py-4 text-left">Type</th>
                <th className="py-4 text-left">Quantity</th>
                <th className="py-4 text-left">Officer / Supplier</th>
              </tr>
            </thead>
            <tbody className="text-green-800">
              {[
                ["Today", "Walkie-Talkie HT-500", "Issued", "12", "Guard - Mike Ross"],
                ["Today", "Security Uniform", "Received", "50", "Uniform Suppliers Ltd"],
                ["Yesterday", "Flashlight", "Issued", "25", "Night Shift Team"],
              ].map((row, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-green-50">
                  <td className="py-4">{row[0]}</td>
                  <td className="py-4 font-medium">{row[1]}</td>
                  <td className="py-4">
                    <span className={`px-3 py-1 rounded-full text-xs ${row[2] === 'Issued' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                      {row[2]}
                    </span>
                  </td>
                  <td className="py-4">{row[3]}</td>
                  <td className="py-4 text-green-700">{row[4]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;