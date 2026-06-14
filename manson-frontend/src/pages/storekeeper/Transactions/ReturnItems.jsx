import React, { useState } from 'react';

const ReturnItems = () => {
  const [formData, setFormData] = useState({
    item: '',
    quantity: '',
    officer: '',
    condition: 'Good',
    remarks: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Items returned and updated in inventory!");
  };

  return (
    <div className="bg-[#f6f8f7]">
      <h1 className="mb-8 text-3xl font-bold text-green-800">Return Items</h1>

      <div className="max-w-2xl p-8 bg-white shadow-sm rounded-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 font-medium text-green-800">Item Being Returned</label>
            <select
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              value={formData.item}
              onChange={(e) => setFormData({...formData, item: e.target.value})}
              required
            >
              <option value="">-- Select Item --</option>
              <option value="Walkie-Talkie HT-500">Walkie-Talkie HT-500</option>
              <option value="Security Uniform">Security Uniform</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block mb-2 font-medium text-green-800">Quantity Returned</label>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="block mb-2 font-medium text-green-800">Condition</label>
              <select
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.condition}
                onChange={(e) => setFormData({...formData, condition: e.target.value})}
              >
                <option value="Good">Good</option>
                <option value="Damaged">Damaged</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Returning Officer</label>
            <input
              type="text"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="Officer Name / ID"
              value={formData.officer}
              onChange={(e) => setFormData({...formData, officer: e.target.value})}
              required
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Remarks</label>
            <textarea
              rows="3"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="Any additional notes..."
              value={formData.remarks}
              onChange={(e) => setFormData({...formData, remarks: e.target.value})}
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full py-4 font-semibold text-white bg-green-800 rounded-xl hover:bg-green-700"
          >
            Confirm Return
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReturnItems;