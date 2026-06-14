import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

const AddItem = () => {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    quantity: '',
    minStock: '',
    unit: 'pcs',
    description: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("New item added successfully!");
    // Add your API call here
  };

  return (
    <div className="bg-[#f6f8f7] max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <ArrowLeft className="w-6 h-6 text-green-800 cursor-pointer" />
        <h1 className="text-3xl font-bold text-green-800">Add New Item</h1>
      </div>

      <div className="p-8 bg-white shadow-sm rounded-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block mb-2 font-medium text-green-800">Item Name</label>
              <input
                type="text"
                className="w-full px-4 py-3 text-green-800 border border-green-800 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="e.g. Walkie-Talkie HT-500"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
              />
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">Category</label>
              <select
                className="w-full px-4 py-3 bg-green-500 border border-gray-800 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
                required
              >
                <option value="">Select Category</option>
                <option value="Communication">Communication</option>
                <option value="Uniform">Uniform</option>
                <option value="Equipment">Equipment</option>
                <option value="Weapon">Weapon</option>
                <option value="Accessories">Accessories</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">Initial Quantity</label>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-800 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required
              />
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">Minimum Stock Level</label>
              <input
                type="number"
                className="w-full px-4 py-3 text-green-800 border border-gray-800 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.minStock}
                onChange={(e) => setFormData({...formData, minStock: e.target.value})}
                required
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Description</label>
            <textarea
              rows="4"
              className="w-full px-4 py-3 text-green-800 border border-green-800 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="Additional information about the item..."
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            ></textarea>
          </div>

          <div className="flex gap-4 pt-6">
            <button
              type="submit"
              className="flex-1 py-4 font-semibold text-white transition bg-green-800 rounded-xl hover:bg-green-700"
            >
              Add Item to Inventory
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

export default AddItem;