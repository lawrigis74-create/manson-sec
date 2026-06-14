import React, { useState, useEffect } from 'react';

const GuardApplicationForm = () => {
  const today = new Date().toISOString().split('T')[0];

  const initialFormState = {
    firstName: '',
    lastName: '',
    idNumber: '',
    email: '',
    phoneNumber: '254',
    assignedShift: 'Day',
    guardQuantity: 1,
    totalAmount: 20000,
    locationArea: '',
    locationType: 'Apartment',
    otherDescription: '',
    commencementDate: ''
  };

  const [formData, setFormData] = useState(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Auto-calculate total amount based on shift and quantity
  useEffect(() => {
    const rate = formData.assignedShift === 'Day' ? 20000 : 25000;
    setFormData(prev => ({
      ...prev,
      totalAmount: rate * Number(prev.guardQuantity || 1)
    }));
  }, [formData.assignedShift, formData.guardQuantity]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'idNumber') {
      if (!/^\d*$/.test(value) || value.length > 8) return;
    }
    if (name === 'phoneNumber') {
      if (!/^\d*$/.test(value) || value.length > 12) return;
    }
    if (name === 'guardQuantity') {
      if (parseInt(value) < 1) return;
    }
    if (name === 'firstName' || name === 'lastName') {
      if (!/^[a-zA-Z\s]*$/.test(value)) return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage({ type: '', text: '' });

    // Final validation
    if (formData.idNumber.length !== 8) {
      setMessage({ type: 'error', text: 'ID Number must be exactly 8 digits.' });
      setIsSubmitting(false);
      return;
    }
    if (formData.phoneNumber.length !== 12) {
      setMessage({ type: 'error', text: 'Phone number must be 12 digits starting with 254.' });
      setIsSubmitting(false);
      return;
    }
    if (!formData.commencementDate) {
      setMessage({ type: 'error', text: 'Please select a commencement date.' });
      setIsSubmitting(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:5001/api/guards/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage({
          type: 'success',
          text: 'Application submitted successfully! We will contact you shortly.'
        });
        setFormData(initialFormState); // Reset form
      } else {
        setMessage({
          type: 'error',
          text: result.error || result.message || 'Failed to submit application.'
        });
      }
    } catch (error) {
      console.error('Submission error:', error);
      setMessage({
        type: 'error',
        text: 'Cannot connect to server. Please ensure the backend is running.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6 md:p-10 font-sans">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white border border-green-100 shadow-xl rounded-3xl overflow-hidden">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-green-800 to-green-700 text-white px-8 py-10">
            <h1 className="text-3xl font-bold tracking-tight">Manson Security Services</h1>
            <p className="text-green-100 mt-2 text-lg">Professional Guard Deployment Request</p>
          </div>

          <div className="p-8 md:p-10">
            {message.text && (
              <div className={`mb-6 p-4 rounded-2xl text-center font-medium text-sm ${
                message.type === 'success' 
                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                  : 'bg-red-100 text-red-700 border border-red-200'
              }`}>
                {message.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              
              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-semibold mb-4 text-green-800">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">First Name</label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Last Name</label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">ID Number (8 digits)</label>
                  <input
                    type="text"
                    name="idNumber"
                    value={formData.idNumber}
                    onChange={handleChange}
                    required
                    maxLength={8}
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Phone Number (254...)</label>
                  <input
                    type="text"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Shift Type</label>
                  <select
                    name="assignedShift"
                    value={formData.assignedShift}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  >
                    <option value="Day">Day Shift - KSh 20,000 / guard</option>
                    <option value="Night">Night Shift - KSh 25,000 / guard</option>
                  </select>
                </div>
              </div>

              {/* Service Details */}
              <div className="bg-green-50 border border-green-100 p-6 rounded-3xl">
                <h3 className="text-lg font-semibold mb-5 text-green-800">Service Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Number of Guards Needed</label>
                    <input
                      type="number"
                      name="guardQuantity"
                      value={formData.guardQuantity}
                      onChange={handleChange}
                      min="1"
                      className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Total Amount (KES)</label>
                    <div className="text-3xl font-bold text-green-800 pt-2">
                      {formData.totalAmount.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Location Area</label>
                <input
                  type="text"
                  name="locationArea"
                  value={formData.locationArea}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  placeholder="e.g. Githunguri, Machakos"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Premise Type</label>
                  <select
                    name="locationType"
                    value={formData.locationType}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  >
                    <option value="Apartment">Apartment / Residential</option>
                    <option value="School">School / Institution</option>
                    <option value="Hotel">Hotel / Hospitality</option>
                    <option value="Event">Event / Temporary</option>
                    <option value="Car Dealer">Car Dealer / Showroom</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Commencement Date</label>
                  <input
                    type="date"
                    name="commencementDate"
                    value={formData.commencementDate}
                    onChange={handleChange}
                    min={today}
                    required
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white"
                  />
                </div>
              </div>

              {formData.locationType === 'Other' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Describe Location / Special Requirements</label>
                  <textarea
                    name="otherDescription"
                    value={formData.otherDescription}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500 bg-white resize-y"
                    placeholder="Please provide more details..."
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 mt-6 bg-green-800 hover:bg-green-900 disabled:bg-green-400 text-white font-bold text-lg rounded-2xl transition-all shadow-md"
              >
                {isSubmitting ? 'Processing Application...' : 'CONFIRM & SUBMIT BOOKING'}
              </button>
            </form>
          </div>

          <div className="px-8 py-5 bg-green-50 border-t border-green-100 text-center text-xs text-green-600">
            All applications are reviewed within 24 hours • Manson Security © 2026
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuardApplicationForm;