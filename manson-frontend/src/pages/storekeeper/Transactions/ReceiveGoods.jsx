import React, { useState } from 'react';

const ReceiveGoods = () => {
  const [formData, setFormData] = useState({
    supplier: '',
    item: '',
    quantity: '',
    invoiceNo: '',
    date: new Date().toISOString().split('T')[0],
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Goods received and updated in inventory!");
  };

  return (
    <div className="bg-[#f6f8f7]">
      <h1 className="mb-8 text-3xl font-bold text-green-800">Receive Goods</h1>

      <div className="max-w-2xl p-8 bg-white shadow-sm rounded-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 font-medium text-green-800">Supplier Name</label>
            <input
              type="text"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="e.g. Elite Uniform Suppliers"
              value={formData.supplier}
              onChange={(e) => setFormData({...formData, supplier: e.target.value})}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block mb-2 font-medium text-green-800">Item Received</label>
              <select
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.item}
                onChange={(e) => setFormData({...formData, item: e.target.value})}
                required
              >
                <option value="">-- Select Item --</option>
                <option value="Security Uniform">Security Uniform</option>
                <option value="Walkie-Talkie">Walkie-Talkie</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 font-medium text-green-800">Quantity Received</label>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">Invoice / Reference No.</label>
            <input
              type="text"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="INV-20260508"
              value={formData.invoiceNo}
              onChange={(e) => setFormData({...formData, invoiceNo: e.target.value})}
            />
          </div>

          <button
            type="submit"
            className="w-full py-4 font-semibold text-white bg-green-800 rounded-xl hover:bg-green-700"
          >
            Confirm Receipt
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReceiveGoods;