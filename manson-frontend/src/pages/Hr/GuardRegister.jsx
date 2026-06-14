// src/pages/GuardRegister.jsx
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Package, Save, Search, Printer, Download, Edit3, Send, AlertTriangle } from 'lucide-react';

const GuardRegister = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  const [formData, setFormData] = useState({
    transactionType: 'Issue',
    guardName: '',
    guardId: '',
    assignedSite: '',
    uniforms: [],
    outerwear: [],
    footwear: [],
    stationery: [],
    itemCondition: 'New',
    notes: '',
    signature: '',
    timestamp: '',
  });

  // Sample Guards
  const guards = [
    { id: "G001", name: "John Mwangi", rank: "Senior Guard" },
    { id: "G002", name: "Peter Omondi", rank: "Guard" },
    { id: "G003", name: "James Kamau", rank: "Guard" },
    { id: "G004", name: "Mary Akinyi", rank: "Lady Guard" },
    { id: "G005", name: "David Kiprono", rank: "Senior Guard" },
  ];

  const filteredGuards = guards.filter(guard =>
    guard.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guard.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectGuard = (guard) => {
    setFormData(prev => ({
      ...prev,
      guardName: guard.name,
      guardId: guard.id
    }));
    setSearchTerm(guard.name);
  };

  const uniformItems = ["Trousers", "Shirts (Green)", "Shirts (White)", "Raincoat", "Cape"];
  const outerwearItems = ["Sweater", "Jacket"];
  const footwearItems = ["Boots", "Shoe Polish", "Brush"];
  const stationeryItems = ["Books", "Pens", "Site ID Card"];

  const handleCheckbox = (category, item) => {
    setFormData(prev => ({
      ...prev,
      [category]: prev[category].includes(item)
        ? prev[category].filter(i => i !== item)
        : [...prev[category], item]
    }));
  };

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Digital Signature Drawing
  const startDrawing = (e) => {
    setIsDrawing(true);
    const ctx = signatureRef.current.getContext('2d');
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = signatureRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX || 0) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY || 0) - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearSignature = () => {
    const ctx = signatureRef.current.getContext('2d');
    ctx.clearRect(0, 0, signatureRef.current.width, signatureRef.current.height);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.guardName || !formData.assignedSite || !formData.signature) {
      alert("Please fill Guard Name, Assigned Site, and provide signature");
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const timestamp = new Date().toLocaleString();

      const finalData = {
        ...formData,
        timestamp,
        issuedBy: user?.first_name || 'Receptionist',
      };

      setSubmittedData(finalData);
      setShowSuccess(true);
      setIsSubmitting(false);
    }, 800);
  };

  const handlePrint = () => window.print();

  const handleDownload = () => {
    alert("✅ Download started! (PDF generation can be added later with html2canvas)");
  };

  const handleSubmitToAccountant = () => {
    alert("✅ Form successfully submitted to Accountant for review!");
    setShowSuccess(false);
    // Reset form
    setFormData({
      transactionType: 'Issue',
      guardName: '',
      guardId: '',
      assignedSite: '',
      uniforms: [],
      outerwear: [],
      footwear: [],
      stationery: [],
      itemCondition: 'New',
      notes: '',
      signature: '',
      timestamp: '',
    });
    setSearchTerm('');
    clearSignature();
  };

  const handleEdit = () => {
    setShowSuccess(false);
  };

  // Loading & Access Control
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
          <p>Loading Guard Register...</p>
        </div>
      </div>
    );
  }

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
    <div className="min-h-screen p-8 text-white bg-gray-950">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 px-6 py-3 mb-10 text-gray-300 bg-gray-800 hover:bg-gray-700 rounded-2xl hover:text-white"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-12 text-center">
          <Package className="w-12 h-12 mx-auto mb-4 text-emerald-500" />
          <h1 className="text-5xl font-bold">Guard Register</h1>
          <p className="mt-2 text-xl text-gray-400">Issue / Return Staff Equipment</p>
        </div>

        {/* Main Form */}
        <div className="p-10 bg-gray-900 rounded-3xl">
          <form onSubmit={handleSubmit} className="space-y-10">

            {/* Transaction Type */}
            <div>
              <label className="block mb-3 text-sm font-medium text-gray-300">Transaction Type</label>
              <div className="flex gap-8">
                {['Issue', 'Return'].map(type => (
                  <label key={type} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="transactionType"
                      value={type}
                      checked={formData.transactionType === type}
                      onChange={handleChange}
                      className="w-5 h-5 accent-emerald-500"
                    />
                    <span className="text-lg font-medium">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Guard Details */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Guard Name / ID *</label>
                <div className="relative">
                  <Search className="absolute text-gray-500 left-4 top-4" size={20} />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full p-4 pl-12 bg-gray-800 border border-gray-700 rounded-2xl focus:border-emerald-500"
                    placeholder="Search guard by name or ID..."
                  />
                </div>
                {searchTerm && filteredGuards.length > 0 && (
                  <div className="mt-2 overflow-auto bg-gray-800 border border-gray-700 rounded-2xl max-h-60">
                    {filteredGuards.map(guard => (
                      <div
                        key={guard.id}
                        onClick={() => selectGuard(guard)}
                        className="p-4 border-b border-gray-700 cursor-pointer hover:bg-gray-700 last:border-none"
                      >
                        <span className="font-medium">{guard.name}</span>
                        <span className="ml-2 text-gray-400">({guard.id})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Assigned Site *</label>
                <input
                  type="text"
                  name="assignedSite"
                  value={formData.assignedSite}
                  onChange={handleChange}
                  required
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-emerald-500"
                  placeholder="e.g. North Gate, Main Building"
                />
              </div>
            </div>

            {/* Item Checklist */}
            <div>
              <h3 className="mb-6 text-xl font-semibold">Item Checklist</h3>
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <div>
                  <h4 className="mb-4 font-medium text-gray-300">Uniforms</h4>
                  {uniformItems.map(item => (
                    <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.uniforms.includes(item)}
                        onChange={() => handleCheckbox('uniforms', item)}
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
                        <input type="checkbox" checked={formData.outerwear.includes(item)} onChange={() => handleCheckbox('outerwear', item)} className="w-5 h-5 accent-emerald-500" />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>

                  <div>
                    <h4 className="mb-4 font-medium text-gray-300">Footwear / Care</h4>
                    {footwearItems.map(item => (
                      <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                        <input type="checkbox" checked={formData.footwear.includes(item)} onChange={() => handleCheckbox('footwear', item)} className="w-5 h-5 accent-emerald-500" />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>

                  <div>
                    <h4 className="mb-4 font-medium text-gray-300">Stationery</h4>
                    {stationeryItems.map(item => (
                      <label key={item} className="flex items-center gap-3 mb-3 cursor-pointer">
                        <input type="checkbox" checked={formData.stationery.includes(item)} onChange={() => handleCheckbox('stationery', item)} className="w-5 h-5 accent-emerald-500" />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Condition & Notes */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Item Condition</label>
                <select
                  name="itemCondition"
                  value={formData.itemCondition}
                  onChange={handleChange}
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-emerald-500"
                >
                  <option value="New">New</option>
                  <option value="Used">Used (Good Condition)</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={3}
                  className="w-full p-4 bg-gray-800 border border-gray-700 rounded-2xl focus:border-emerald-500"
                  placeholder="Any additional remarks..."
                />
              </div>
            </div>

            {/* Digital Signature */}
            <div>
              <label className="block mb-3 text-sm font-medium text-gray-300">Guard's Digital Signature *</label>
              <div className="p-4 border border-gray-700 rounded-3xl bg-gray-950">
                <canvas
                  ref={signatureRef}
                  width={680}
                  height={200}
                  className="w-full bg-white border border-gray-300 rounded-2xl cursor-crosshair"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                />
                <button
                  type="button"
                  onClick={clearSignature}
                  className="px-6 py-2 mt-4 text-sm bg-gray-800 hover:bg-gray-700 rounded-xl"
                >
                  Clear Signature
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center w-full gap-3 py-6 text-xl font-semibold transition-all bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-700 rounded-2xl"
            >
              <Save size={28} />
              {isSubmitting ? "Submitting..." : "Submit Transaction"}
            </button>
          </form>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccess && submittedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-2xl p-10 text-center bg-gray-900 rounded-3xl">
            <div className="mb-6 text-6xl text-emerald-500">✅</div>
            <h2 className="mb-2 text-3xl font-bold">Transaction Completed Successfully</h2>
            <p className="mb-8 text-gray-400">Equipment record has been logged</p>

            <div className="p-8 mb-10 space-y-4 text-left bg-gray-800 rounded-2xl">
              <p><strong>Transaction Type:</strong> {submittedData.transactionType}</p>
              <p><strong>Guard:</strong> {submittedData.guardName} ({submittedData.guardId})</p>
              <p><strong>Assigned Site:</strong> {submittedData.assignedSite}</p>
              <p><strong>Condition:</strong> {submittedData.itemCondition}</p>
              <p><strong>Timestamp:</strong> {submittedData.timestamp}</p>
              <p><strong>Issued By:</strong> {submittedData.issuedBy}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button onClick={handleEdit} className="flex items-center justify-center gap-2 py-4 font-medium bg-gray-800 hover:bg-gray-700 rounded-2xl">
                <Edit3 size={20} /> Edit
              </button>
              <button onClick={handlePrint} className="flex items-center justify-center gap-2 py-4 font-medium bg-gray-800 hover:bg-gray-700 rounded-2xl">
                <Printer size={20} /> Print
              </button>
              <button onClick={handleDownload} className="flex items-center justify-center gap-2 py-4 font-medium bg-gray-800 hover:bg-gray-700 rounded-2xl">
                <Download size={20} /> Download
              </button>
              <button onClick={handleSubmitToAccountant} className="flex items-center justify-center gap-2 py-4 font-medium bg-violet-600 hover:bg-violet-700 rounded-2xl">
                <Send size={20} /> Submit to Accountant
              </button>
            </div>

            <button
              onClick={() => setShowSuccess(false)}
              className="mt-8 text-sm text-gray-400 hover:text-white"
            >
              Close Window
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuardRegister;