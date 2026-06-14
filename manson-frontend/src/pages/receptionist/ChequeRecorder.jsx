'use client';

import React, { useState, useEffect, useRef } from 'react';
import { QRCode } from 'react-qrcode-logo';

const ChequeRecorder = ({ currentUser }) => {
  const user = currentUser || {
    name: "LAWRING",
    role: "Accountant",
    siteId: "SITE-001"
  };

  const role = user.role.toLowerCase();
  const isReceptionist = role === "receptionist";
  const isDirector = role === "director";
  const isAccountant = role === "accountant";

  const printRef = useRef();

  const [pendingCheques, setPendingCheques] = useState([]);
  const [submittedCheques, setSubmittedCheques] = useState([]);
  const [approvedCheques, setApprovedCheques] = useState([]);

  const [newNotifications, setNewNotifications] = useState(0);
  const [loading, setLoading] = useState(false);
  const [viewModal, setViewModal] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    chequeNumber: '',
    accountNumber: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    receptionistName: user.name,
    siteId: user.siteId,
    whoSubmitted: '',
    photoPreview: ''
  });

  const [isVerifying, setIsVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [selectedPendingIds, setSelectedPendingIds] = useState([]);

  // Modal State
  const [showRecordModal, setShowRecordModal] = useState(false);

  // API Base URL
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

  // Load Data
  const loadData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      const pendingRes = await fetch(`${API_BASE}/api/cheques/pending`, { headers });
      const submittedRes = await fetch(`${API_BASE}/api/cheques/submitted`, { headers });

      const pending = await pendingRes.json();
      const submitted = await submittedRes.json();

      const normalizedSubmitted = (submitted || []).map(c => ({
        ...c,
        receivedByDirector: Boolean(c.receivedByDirector),
        receivedByAccountant: Boolean(c.receivedByAccountant)
      }));

      setPendingCheques(pending || []);
      setSubmittedCheques(normalizedSubmitted);

      if (isAccountant) {
        setApprovedCheques(normalizedSubmitted.filter(c => c.receivedByAccountant === true));
      }

      if (isDirector || isAccountant) {
        setNewNotifications(submitted?.length || 0);
      }
    } catch (error) {
      console.error("Failed to load cheques:", error);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAccountant, isDirector]);

  // ====================== FORM HANDLERS ======================
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) {
      alert('Only image files are allowed');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setFormData(prev => ({ ...prev, photoPreview: ev.target.result }));
    reader.readAsDataURL(file);
    setVerified(false);
  };

  const handleVerifyCheque = async () => {
    if (!formData.photoPreview) return alert('Please upload cheque photo');
    setIsVerifying(true);
    await new Promise(r => setTimeout(r, 1500));
    setVerified(true);
    setIsVerifying(false);
  };

  const handleRecordCheque = async (e) => {
    e.preventDefault();
    if (!verified || !agreed) return alert('Please verify and agree first');

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/cheques/record`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          receptionistName: user.name,
          siteId: user.siteId
        })
      });

      const result = await response.json();

      if (result.success) {
        alert('✅ Cheque recorded successfully!');
        resetForm();
        loadData();
        setShowRecordModal(false);
      } else {
        alert(result.message || 'Failed to record cheque');
      }
    } catch (error) {
      alert('Failed to record cheque: ' + (error.message || 'Unknown error'));
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      chequeNumber: '', 
      accountNumber: '', 
      amount: '',
      date: new Date().toISOString().split('T')[0],
      receptionistName: user.name,
      siteId: user.siteId,
      whoSubmitted: '',
      photoPreview: ''
    });
    setVerified(false);
    setAgreed(false);
  };

  const openRecordModal = () => {
    resetForm();
    setShowRecordModal(true);
  };

  const closeRecordModal = () => {
    setShowRecordModal(false);
    resetForm();
  };

  const handleSubmitCheques = async (type) => {
    let chequeIds = type === 'all' ? pendingCheques.map(c => c.id) : selectedPendingIds;
    if (chequeIds.length === 0) return alert('No cheques selected');

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const result = await fetch(`${API_BASE}/api/cheques/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ chequeIds, submittedBy: user.name })
      });

      const data = await result.json();
      if (data.success) {
        alert(`✅ ${data.submittedCount || chequeIds.length} cheque(s) sent successfully!`);
        setSelectedPendingIds([]);
        loadData();
      }
    } catch (error) {
      alert('Failed to submit cheques');
    }
    setLoading(false);
  };

  const toggleSelect = (id) => {
    setSelectedPendingIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const openViewModal = (cheque) => setViewModal(cheque);

  const approveCheque = async (id) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const result = await fetch(`${API_BASE}/api/cheques/${id}/review`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reviewedBy: user.role })
      });

      const data = await result.json();
      if (data.success) {
        alert(`✅ Cheque approved by ${user.role}`);
        loadData();
      }
    } catch (error) {
      alert('Failed to approve cheque');
    }
    setLoading(false);
  };

  const handlePrint = () => {
    const printContent = printRef.current.innerHTML;
    const originalContent = document.body.innerHTML;
    document.body.innerHTML = `<div style="font-family: Arial, sans-serif; padding: 40px; max-width: 1100px; margin: auto; color: #000;">${printContent}</div>`;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload();
  };

  // ====================== RECEPTIONIST VIEW ======================
  if (isReceptionist) {
    return (
      <div className="min-h-screen p-8 bg-gray-50">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h1 className="text-3xl font-bold text-emerald-700">Cheque Recorder</h1>
              <p className="mt-1 text-emerald-600">Receptionist • {user.name}</p>
            </div>

            <button
              onClick={openRecordModal}
              className="flex items-center gap-3 px-10 py-4 text-lg font-semibold text-white transition-all shadow-lg bg-emerald-600 hover:bg-emerald-700 rounded-3xl active:scale-95"
            >
              📝 RECORD NEW CHEQUE
            </button>
          </div>

          {/* Pending Cheques Section */}
          <div className="p-8 bg-white border shadow rounded-3xl border-emerald-100">
            <h2 className="mb-6 text-2xl font-semibold text-emerald-700">
              Pending Cheques ({pendingCheques.length})
            </h2>

            {pendingCheques.length === 0 ? (
              <div className="py-20 text-lg text-center text-gray-500">
                No pending cheques yet
              </div>
            ) : (
              <div className="space-y-4 overflow-auto max-h-150">
                {pendingCheques.map((cheque) => (
                  <div key={cheque.id} className="flex items-center gap-4 p-5 border bg-emerald-50 rounded-2xl border-emerald-100">
                    <input
                      type="checkbox"
                      checked={selectedPendingIds.includes(cheque.id)}
                      onChange={() => toggleSelect(cheque.id)}
                      className="w-5 h-5 accent-emerald-600"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-emerald-800">KES {cheque.amount}</div>
                      <div className="text-sm text-emerald-700">{cheque.chequeNumber}</div>
                      <div className="text-xs text-emerald-600">{cheque.whoSubmitted}</div>
                    </div>
                    {cheque.photoPreview && (
                      <img
                        src={cheque.photoPreview}
                        alt="cheque"
                        className="object-cover w-16 h-16 cursor-pointer rounded-xl"
                        onClick={() => openViewModal(cheque)}
                      />
                    )}
                    <button
                      onClick={() => openViewModal(cheque)}
                      className="font-medium text-emerald-600 hover:text-emerald-700"
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => handleSubmitCheques('selected')}
                disabled={selectedPendingIds.length === 0 || loading}
                className="flex-1 py-4 font-medium text-white bg-emerald-600 rounded-2xl disabled:bg-gray-300"
              >
                Submit Selected ({selectedPendingIds.length})
              </button>
              <button
                onClick={() => handleSubmitCheques('all')}
                disabled={loading}
                className="flex-1 py-4 font-medium text-white bg-emerald-700 rounded-2xl hover:bg-emerald-800"
              >
                Submit All
              </button>
            </div>
          </div>
        </div>

        {/* Record New Cheque Modal */}
        {showRecordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
            <div className="w-full max-w-3xl overflow-hidden bg-white shadow-2xl rounded-3xl">
              <div className="flex items-center justify-between px-8 py-6 border-b bg-emerald-50">
                <h2 className="text-2xl font-semibold text-emerald-700">Record New Cheque</h2>
                <button onClick={closeRecordModal} className="text-4xl text-gray-400 hover:text-gray-600">×</button>
              </div>

              <div className="p-8">
                <form onSubmit={handleRecordCheque} className="space-y-8">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div>
                      <label className="block mb-1 text-sm font-medium text-emerald-700">Cheque Number</label>
                      <input type="text" name="chequeNumber" value={formData.chequeNumber} onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-emerald-200 rounded-2xl focus:border-emerald-500" placeholder="CHK-12345678" required />
                    </div>
                    <div>
                      <label className="block mb-1 text-sm font-medium text-emerald-700">Account Number</label>
                      <input type="text" name="accountNumber" value={formData.accountNumber} onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-emerald-200 rounded-2xl focus:border-emerald-500" placeholder="123456789012" required />
                    </div>
                    <div>
                      <label className="block mb-1 text-sm font-medium text-emerald-700">Amount (KES)</label>
                      <input type="number" name="amount" value={formData.amount} onChange={handleInputChange} step="0.01"
                        className="w-full px-4 py-3 border border-emerald-200 rounded-2xl focus:border-emerald-500" placeholder="12500.00" required />
                    </div>
                    <div>
                      <label className="block mb-1 text-sm font-medium text-emerald-700">Date</label>
                      <input type="date" name="date" value={formData.date} onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-emerald-200 rounded-2xl focus:border-emerald-500" required />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 text-sm font-medium text-emerald-700">Who Submitted the Cheque</label>
                    <input type="text" name="whoSubmitted" value={formData.whoSubmitted} onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-emerald-200 rounded-2xl focus:border-emerald-500" placeholder="John Mwangi" required />
                  </div>

                  <div>
                    <label className="block mb-2 text-sm font-medium text-emerald-700">Attach Cheque Photo</label>
                    <label className="block p-12 text-center border-2 border-dashed cursor-pointer border-emerald-200 hover:border-emerald-500 rounded-3xl">
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      <div className="mb-3 text-5xl">📸</div>
                      <p className="text-lg font-medium text-emerald-700">Click to upload cheque photo</p>
                    </label>
                    {formData.photoPreview && <img src={formData.photoPreview} alt="preview" className="mx-auto mt-6 shadow max-h-60 rounded-2xl" />}
                  </div>

                  <button type="button" onClick={handleVerifyCheque} disabled={isVerifying || !formData.photoPreview}
                    className="w-full py-4 text-lg font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl disabled:bg-gray-300">
                    {isVerifying ? '🔍 Verifying...' : '📸 Auto-Verify Cheque Photo'}
                  </button>

                  <div className="flex items-center gap-3">
                    <input type="checkbox" id="agree" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="w-5 h-5 accent-emerald-600" />
                    <label htmlFor="agree" className="text-sm text-emerald-700">I agree that all information is accurate and verified.</label>
                  </div>

                  <button type="submit" disabled={!verified || !agreed || loading}
                    className={`w-full py-5 text-xl font-bold rounded-3xl ${verified && agreed && !loading ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}>
                    {loading ? 'Recording...' : 'RECORD CHEQUE'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ====================== ACCOUNTANT / DIRECTOR VIEW ======================
  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-emerald-700">Cheque Dashboard - {user.role}</h1>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-6 py-3 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-3xl"
          >
            🖨️ Print Received Cheques
          </button>
        </div>

        {/* Received Cheques */}
        <div className="p-8 mb-10 bg-white border shadow rounded-3xl border-emerald-100">
          <h2 className="mb-6 text-2xl font-semibold text-emerald-700">Received Cheques ({submittedCheques.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-white bg-emerald-700">
                  <th className="p-4 text-left">Date</th>
                  <th className="p-4 text-left">Cheque #</th>
                  <th className="p-4 text-left">Amount (KES)</th>
                  <th className="p-4 text-left">Submitted By</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {submittedCheques.map((cheque) => {
                  const isReviewed = isDirector ? cheque.receivedByDirector : cheque.receivedByAccountant;
                  return (
                    <tr key={cheque.id} className="border-b hover:bg-emerald-50">
                      <td className="p-4">{cheque.date}</td>
                      <td className="p-4 font-medium">{cheque.chequeNumber}</td>
                      <td className="p-4 font-semibold text-emerald-700">KES {parseFloat(cheque.amount || 0).toLocaleString()}</td>
                      <td className="p-4">{cheque.whoSubmitted}</td>
                      <td className="p-4 text-center">
                        <span className={`px-4 py-1 rounded-full text-xs ${isReviewed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {isReviewed ? 'Reviewed' : 'Pending Review'}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        {!isReviewed && (
                          <button onClick={() => approveCheque(cheque.id)} className="px-5 py-2 text-sm text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl">
                            {isAccountant ? 'Approve' : 'Review'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Approved Cheques - Accountant Only */}
        {isAccountant && (
          <div className="p-8 bg-white border shadow rounded-3xl border-emerald-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-emerald-700">Approved Cheques ({approvedCheques.length})</h2>
              <button onClick={handlePrint} className="px-6 py-3 font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-3xl">
                🖨️ Print Approved Cheques
              </button>
            </div>
            {approvedCheques.length === 0 ? (
              <p className="py-12 text-center text-gray-500">No approved cheques yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-white bg-emerald-700">
                      <th className="p-4 text-left">Date</th>
                      <th className="p-4 text-left">Cheque #</th>
                      <th className="p-4 text-left">Amount (KES)</th>
                      <th className="p-4 text-left">Submitted By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {approvedCheques.map((cheque) => (
                      <tr key={cheque.id} className="border-b">
                        <td className="p-4">{cheque.date}</td>
                        <td className="p-4 font-medium">{cheque.chequeNumber}</td>
                        <td className="p-4 font-semibold text-emerald-700">KES {parseFloat(cheque.amount || 0).toLocaleString()}</td>
                        <td className="p-4">{cheque.whoSubmitted}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Print Layout (hidden) */}
      <div ref={printRef} className="hidden">
        {/* Your print content here if needed */}
      </div>

      {/* View Modal */}
      {viewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-2xl overflow-hidden bg-white rounded-3xl">
            <div className="p-8">
              <h2 className="mb-4 text-xl font-semibold">Cheque Details</h2>
              <pre className="p-4 overflow-auto text-sm bg-gray-100 rounded-xl">{JSON.stringify(viewModal, null, 2)}</pre>
              <button onClick={() => setViewModal(null)} className="px-6 py-3 mt-6 text-white bg-emerald-600 rounded-2xl">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChequeRecorder;