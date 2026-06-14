import React, { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';

const EditItem = () => {
  const [formData, setFormData] = useState({
    name: "Walkie-Talkie HT-500",
    category: "Communication",
    quantity: "87",
    minStock: "30",
    unit: "pcs",
    description: "High-quality two-way radio with long battery life.",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Item updated successfully!");
  };

  return (
    <div className="bg-[#f6f8f7] max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <ArrowLeft className="w-6 h-6 text-green-800 cursor-pointer" />
        <h1 className="text-3xl font-bold text-green-800">Edit Item</h1>
      </div>

      <div className="p-8 bg-white shadow-sm rounded-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block mb-2 font-medium text-green-800">Item Name</label>
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">Category</label>
              <select
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
              >
                <option value="Communication">Communication</option>
                <option value="Uniform">Uniform</option>
                <option value="Equipment">Equipment</option>
                <option value="Weapon">Weapon</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">Current Quantity</label>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
              />
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">Minimum Stock Level</label>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.minStock}
                onChange={(e) => setFormData({...formData, minStock: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Description</label>
            <textarea
              rows="4"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            ></textarea>
          </div>

          <div className="flex gap-4 pt-6">
            <button
              type="submit"
              className="flex items-center justify-center flex-1 gap-2 py-4 font-semibold text-white bg-green-800 rounded-xl hover:bg-green-700"
            >
              <Save className="w-5 h-5" /> Save Changes
            </button>
            <button
              type="button"
              className="flex-1 py-4 font-semibold text-green-800 border border-green-800 rounded-xl hover:bg-green-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditItem;