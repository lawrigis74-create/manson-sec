import React, { useState } from 'react';
import { ArrowLeft, Save, AlertTriangle } from 'lucide-react';

const StockAdjustment = () => {
  const [formData, setFormData] = useState({
    item: '',
    adjustmentType: 'addition', // addition or reduction
    quantity: '',
    reason: '',
    remarks: '',
    referenceNo: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert('Stock adjustment recorded successfully!');
    // TODO: Connect to backend API
    console.log('Stock Adjustment:', formData);
  };

  return (
    <div className="bg-[#f6f8f7]">
      <div className="flex items-center gap-3 mb-8">
        <ArrowLeft 
          className="w-6 h-6 text-green-800 cursor-pointer" 
          onClick={() => window.history.back()}
        />
        <h1 className="text-3xl font-bold text-green-800">Stock Adjustment</h1>
      </div>

      <div className="max-w-2xl p-8 mx-auto bg-white shadow-sm rounded-2xl">
        <div className="flex items-center gap-3 mb-6 text-amber-600">
          <AlertTriangle className="w-6 h-6" />
          <p className="font-medium">Use this form only for corrections or special adjustments</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 font-medium text-green-800">
              Select Item <span className="text-red-500">*</span>
            </label>
            <select
              name="item"
              value={formData.item}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              required
            >
              <option value="">-- Select Item --</option>
              <option value="1">Walkie-Talkie HT-500</option>
              <option value="2">Security Uniform Shirt</option>
              <option value="3">LED Flashlight</option>
              <option value="4">Baton Stick</option>
              <option value="5">Raincoat</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block mb-2 font-medium text-green-800">
                Adjustment Type <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="adjustmentType"
                    value="addition"
                    checked={formData.adjustmentType === 'addition'}
                    onChange={handleChange}
                    className="w-4 h-4 text-green-800"
                  />
                  <span className="text-green-800">Addition (+)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="adjustmentType"
                    value="reduction"
                    checked={formData.adjustmentType === 'reduction'}
                    onChange={handleChange}
                    className="w-4 h-4 text-green-800"
                  />
                  <span className="text-green-800">Reduction (-)</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block mb-2 font-medium text-green-800">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="Enter quantity"
                min="1"
                required
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">
              Reason for Adjustment <span className="text-red-500">*</span>
            </label>
            <select
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              required
            >
              <option value="">-- Select Reason --</option>
              <option value="Damaged">Damaged / Spoiled</option>
              <option value="Theft">Theft / Loss</option>
              <option value="Count Error">Stock Count Error</option>
              <option value="Return">Return from Officer</option>
              <option value="Donation">Donation / Write-off</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">
              Reference Number
            </label>
            <input
              type="text"
              name="referenceNo"
              value={formData.referenceNo}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="e.g. SA-20260508-001"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-green-800">
              Remarks / Explanation
            </label>
            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows="4"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
              placeholder="Provide detailed explanation for this adjustment..."
            ></textarea>
          </div>

          <div className="flex gap-4 pt-6">
            <button
              type="submit"
              className="flex items-center justify-center flex-1 gap-2 py-4 font-semibold text-white transition bg-green-800 hover:bg-green-700 rounded-xl"
            >
              <Save className="w-5 h-5" />
              Record Adjustment
            </button>

            <button
              type="button"
              onClick={() => window.history.back()}
              className="flex-1 py-4 font-semibold text-green-800 transition border border-green-800 rounded-xl hover:bg-green-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      <p className="mt-8 text-xs text-center text-green-600">
        Note: All stock adjustments are logged and require proper authorization.
      </p>
    </div>
  );
};

export default StockAdjustment;