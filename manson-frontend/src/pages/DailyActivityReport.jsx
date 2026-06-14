// src/pages/DailyActivityReport.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Clock, Save, Package, AlertTriangle } from 'lucide-react';

const DailyActivityReport = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [selectedEvent, setSelectedEvent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [equipmentData, setEquipmentData] = useState({
    uniforms: [],
    outerwear: [],
    footwear: [],
    stationery: [],
    itemCondition: 'New',
    notes: '',
  });

  const [generalNotes, setGeneralNotes] = useState('');

  const commonEvents = [
    "Shift Start", "Shift End", "Patrol Completed", "Delivery Received",
    "Incident Reported", "Break Start", "Break End", "Visitor Handover",
    "Equipment Check", "Other"
  ];

  const uniformItems = ["Trousers", "Shirts (Green)", "Shirts (White)", "Raincoat", "Cape"];
  const outerwearItems = ["Sweater", "Jacket"];
  const footwearItems = ["Boots", "Shoe Polish", "Brush"];
  const stationeryItems = ["Books", "Pens", "Site ID Card"];

  const handleEventSelect = (event) => {
    setSelectedEvent(event);
  };

  const handleEquipmentCheckbox = (category, item) => {
    setEquipmentData(prev => ({
      ...prev,
      [category]: prev[category].includes(item)
        ? prev[category].filter(i => i !== item)
        : [...prev[category], item]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!selectedEvent) {
      alert("Please select an event");
      return;
    }

    if (selectedEvent === "Equipment Check" && 
        equipmentData.uniforms.length === 0 && 
        equipmentData.outerwear.length === 0 && 
        equipmentData.footwear.length === 0 && 
        equipmentData.stationery.length === 0) {
      alert("Please select at least one item for Equipment Check");
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      alert(`✅ Activity Logged Successfully!\n\nEvent: ${selectedEvent}\nTime: ${new Date().toLocaleString()}\nLogged by: ${user?.first_name || 'Staff'}`);

      // Reset form
      setSelectedEvent('');
      setGeneralNotes('');
      setEquipmentData({
        uniforms: [], 
        outerwear: [], 
        footwear: [], 
        stationery: [],
        itemCondition: 'New', 
        notes: ''
      });
      setIsSubmitting(false);
    }, 800);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-[#f6f8f7] ">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-amber-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading Daily Activity Report...</p>
        </div>
      </div>
    );
  }

  // Access control
  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="max-w-md p-10 text-center bg-gray-900 border border-red-800 rounded-3xl">
          <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-3xl font-bold">Please Log In</h2>
          <button 
            onClick={() => navigate('/login')} 
            className="px-8 py-4 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8 text-white bg-[#f6f8f7] ">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 px-6 py-3 mb-10 text-gray-300 transition-all bg-green-700 hover:bg-green-700 rounded-2xl hover:text-white"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-3 mb-4">
            <Clock className="w-10 h-10 text-amber-500" />
            <h1 className="text-5xl font-bold text-green-500">Digital DAR</h1>
          </div>
          <p className="text-xl text-green-400">Daily Activity Report & Event Logging</p>
        </div>

        {/* Event Selection */}
        <div className="grid grid-cols-1 gap-4 mb-12 md:grid-cols-2">
          {commonEvents.map((event) => (
            <button
              key={event}
              onClick={() => handleEventSelect(event)}
              className={`p-6 rounded-3xl border text-center transition-all hover:scale-[1.02] ${
                selectedEvent === event 
                  ? 'border-amber-500 bg-amber-900/30 text-white shadow-xl' 
                  : 'border-gray-700 bg-green-700 hover:border-green-600'
              }`}
            >
              <span className="text-lg font-medium">{event}</span>
            </button>
          ))}
        </div>

        {/* Form Card */}
        {selectedEvent && (
          <div className="max-w-2xl p-10 mx-auto bg-[#19d477]  rounded-3xl">
            <div className="flex items-center gap-4 mb-8">
              <Clock className="w-8 h-8 text-amber-500" />
              <div>
                <h2 className="text-3xl font-bold">Log Activity</h2>
                <p className="text-gray-400">{selectedEvent}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Equipment Check Section */}
              {selectedEvent === "Equipment Check" && (
                <div className="p-8 bg-green-700 border border-gray-700 rounded-2xl">
                  <div className="flex items-center gap-3 mb-6">
                    <Package className="text-emerald-500" size={28} />
                    <h3 className="text-xl font-semibold">Equipment Checklist</h3>
                  </div>

                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div>
                      <h4 className="mb-4 font-medium text-gray-300">Uniforms</h4>
                      {uniformItems.map(item => (
                        <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={equipmentData.uniforms.includes(item)} 
                            onChange={() => handleEquipmentCheckbox('uniforms', item)} 
                            className="w-5 h-5 accent-emerald-500" 
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>

                    <div className="space-y-8">
                      <div>
                        <h4 className="mb-4 font-medium text-gray-300">Outerwear</h4>
                        {outerwearItems.map(item => (
                          <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                            <input type="checkbox" checked={equipmentData.outerwear.includes(item)} onChange={() => handleEquipmentCheckbox('outerwear', item)} className="w-5 h-5 accent-emerald-500" />
                            <span>{item}</span>
                          </label>
                        ))}
                      </div>

                      <div>
                        <h4 className="mb-4 font-medium text-gray-300">Footwear / Care</h4>
                        {footwearItems.map(item => (
                          <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                            <input type="checkbox" checked={equipmentData.footwear.includes(item)} onChange={() => handleEquipmentCheckbox('footwear', item)} className="w-5 h-5 accent-emerald-500" />
                            <span>{item}</span>
                          </label>
                        ))}
                      </div>

                      <div>
                        <h4 className="mb-4 font-medium text-gray-300">Stationery</h4>
                        {stationeryItems.map(item => (
                          <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                            <input type="checkbox" checked={equipmentData.stationery.includes(item)} onChange={() => handleEquipmentCheckbox('stationery', item)} className="w-5 h-5 accent-emerald-500" />
                            <span>{item}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-8">
                    <label className="block mb-2 text-sm font-medium text-gray-300">Item Condition</label>
                    <select
                      value={equipmentData.itemCondition}
                      onChange={(e) => setEquipmentData(prev => ({...prev, itemCondition: e.target.value}))}
                      className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-emerald-500"
                    >
                      <option value="New">New</option>
                      <option value="Used">Used (Good)</option>
                      <option value="Damaged">Damaged</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Additional Notes */}
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Additional Notes (Optional)</label>
                <textarea
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                  rows={5}
                  className="w-full p-5 bg-gray-800 border border-gray-700 rounded-3xl focus:border-amber-500 focus:outline-none"
                  placeholder="Any additional details or observations..."
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center justify-center w-full gap-3 py-6 text-xl font-semibold transition-all bg-amber-600 hover:bg-amber-700 disabled:bg-gray-700 rounded-2xl"
              >
                <Save size={26} />
                {isSubmitting ? "Logging Activity..." : "Log Activity"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyActivityReport;