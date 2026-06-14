import React, { useState } from 'react';

const IssueItems = () => {
  const [formData, setFormData] = useState({
    item: '',
    quantity: '',
    officer: '',
    purpose: '',
    date: new Date().toISOString().split('T')[0],
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Items issued successfully!");
  };

  return (
    <div className="bg-[#f6f8f7]">
      <h1 className="mb-8 text-3xl font-bold text-green-800">Issue Items to Officers</h1>

      <div className="max-w-2xl p-8 bg-white shadow-sm rounded-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 font-medium text-green-800">Select Item</label>
            <select
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              value={formData.item}
              onChange={(e) => setFormData({...formData, item: e.target.value})}
              required
            >
              <option value="">-- Select Item --</option>
              <option value="Walkie-Talkie HT-500">Walkie-Talkie HT-500</option>
              <option value="Security Uniform Shirt">Security Uniform Shirt</option>
              <option value="LED Flashlight">LED Flashlight</option>
              <option value="Baton Stick">Baton Stick</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block mb-2 font-medium text-green-800">Quantity</label>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="block mb-2 font-medium text-green-800">Issue Date</label>
              <input
                type="date"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Officer / Guard Name</label>
            <input
              type="text"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="Enter officer name or ID"
              value={formData.officer}
              onChange={(e) => setFormData({...formData, officer: e.target.value})}
              required
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Purpose / Remarks</label>
            <textarea
              rows="3"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="e.g. Assigned for Day Shift at ABC Mall"
              value={formData.purpose}
              onChange={(e) => setFormData({...formData, purpose: e.target.value})}
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full py-4 mt-4 font-semibold text-white bg-green-800 rounded-xl hover:bg-green-700"
          >
            Issue Items
          </button>
        </form>
      </div>
    </div>
  );
};

export default IssueItems;