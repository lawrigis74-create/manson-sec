import React, { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';

const AddSupplier = () => {
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    itemsSupplied: '',
    notes: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Supplier Data:', formData);
    alert('Supplier added successfully!');
    // Add your API call here (POST to /api/storekeeper/suppliers)
  };

  return (
    <div className="bg-[#f6f8f7] max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <ArrowLeft 
          className="w-6 h-6 text-green-800 cursor-pointer hover:text-green-700" 
          onClick={() => window.history.back()}
        />
        <h1 className="text-3xl font-bold text-green-800">Add New Supplier</h1>
      </div>

      <div className="p-8 bg-white shadow-sm rounded-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Supplier Name */}
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium text-green-800">
                Supplier Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="e.g. Elite Uniform Suppliers Ltd"
                required
              />
            </div>

            {/* Contact Person */}
            <div>
              <label className="block mb-2 font-medium text-green-800">
                Contact Person
              </label>
              <input
                type="text"
                name="contactPerson"
                value={formData.contactPerson}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="e.g. James Kariuki"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block mb-2 font-medium text-green-800">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="+254 712 345 678"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="block mb-2 font-medium text-green-800">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="sales@eliteuniforms.co.ke"
              />
            </div>

            {/* Items Supplied */}
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium text-green-800">
                Items Supplied
              </label>
              <textarea
                name="itemsSupplied"
                value={formData.itemsSupplied}
                onChange={handleChange}
                rows="3"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="Security Uniforms, Raincoats, Boots, Batons, Flashlights..."
              ></textarea>
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium text-green-800">
                Full Address
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows="3"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="P.O. Box 1234, Nairobi, Kenya"
              ></textarea>
            </div>

            {/* Notes */}
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium text-green-800">
                Additional Notes
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows="3"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-800"
                placeholder="Delivery days, payment terms, special conditions..."
              ></textarea>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-8">
            <button
              type="submit"
              className="flex items-center justify-center flex-1 gap-2 py-4 font-semibold text-white transition bg-green-800 hover:bg-green-700 rounded-xl"
            >
              <Save className="w-5 h-5" />
              Save Supplier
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
    </div>
  );
};

export default AddSupplier;