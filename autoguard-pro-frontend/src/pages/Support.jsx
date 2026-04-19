import React, { useState } from 'react';
import { submitTicket } from './TicketService';

const Support = () => {
  const [activeTab, setActiveTab] = useState('submit');
  const [formData, setFormData] = useState({
    subject: '',
    category: 'technical',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [newTicket, setNewTicket] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.message) {
      alert("Subject and Message are required");
      return;
    }

    setIsSubmitting(true);

    // Simulate delay + submit
    setTimeout(() => {
      const ticket = submitTicket(formData, { name: "Current User" }); // Replace with real user later
      setNewTicket(ticket);
      setSubmitSuccess(true);
      setIsSubmitting(false);

      // Reset form after 6 seconds
      setTimeout(() => {
        setFormData({ subject: '', category: 'technical', message: '' });
        setSubmitSuccess(false);
        setNewTicket(null);
      }, 6000);
    }, 1000);
  };

  return (
    <div className="min-h-screen py-8 bg-gray-50">
      <div className="max-w-5xl px-6 mx-auto">
        <h1 className="mb-2 text-4xl font-bold text-gray-900">Support Center</h1>
        <p className="mb-10 text-gray-600">Submit tickets • Get help • Suggest improvements</p>

        {/* Tabs */}
        <div className="flex mb-8 bg-white border-b shadow-sm rounded-t-2xl">
          {['submit', 'customer', 'improvements'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 font-medium transition-all rounded-t-xl ${
                activeTab === tab ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab === 'submit' && '1. Submit Ticket'}
              {tab === 'customer' && '2. Customer Services'}
              {tab === 'improvements' && '3. Improvements'}
            </button>
          ))}
        </div>

        {/* Submit Ticket */}
        {activeTab === 'submit' && (
          <div className="p-8 bg-white shadow rounded-b-2xl">
            {submitSuccess && newTicket ? (
              <div className="py-12 text-center bg-green-50 rounded-2xl">
                <div className="mb-6 text-6xl">✅</div>
                <h2 className="text-3xl font-semibold text-green-700">Ticket Submitted Successfully!</h2>
                <p className="mt-2 font-mono text-xl">Ticket ID: <strong>{newTicket.ticketId}</strong></p>
                <p className="mt-8 text-gray-700">
                  Our support team has received your ticket.<br />
                  You will receive feedback within <strong>24 hours</strong>.
                </p>
                <p className="mt-10 text-sm text-gray-500">
                  If you don’t get any response after 24 hours, please submit a new ticket.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-6">
                {/* Form fields same as before */}
                <div>
                  <label className="block mb-2 text-sm font-medium">Subject *</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    placeholder="e.g. Guard cannot clock in on site"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium">Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="technical">Technical Issue</option>
                    <option value="account">Account/Login</option>
                    <option value="guard">Guard Related</option>
                    <option value="billing">Billing</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium">Message *</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    rows="6"
                    placeholder="Please describe the issue in detail..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 text-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-xl"
                >
                  {isSubmitting ? "Submitting..." : "Submit Ticket"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Customer Services & Improvements tabs remain the same as previous version */}
        {activeTab === 'customer' && (
          <div className="p-10 bg-white shadow rounded-2xl">
            <h2 className="mb-6 text-2xl font-semibold">Customer Services</h2>
            <p className="text-lg text-gray-700">Our team is ready to help you.</p>
            <div className="p-8 mt-8 bg-gray-50 rounded-2xl">
              <p>Email: support@autoguard-pro.com</p>
              <p>Phone: +254 712 345 678</p>
              <p className="mt-4 text-sm text-gray-500">Response time: Within 24 hours</p>
            </div>
          </div>
        )}

        {activeTab === 'improvements' && (
          <div className="p-10 bg-white shadow rounded-2xl">
            <h2 className="mb-6 text-2xl font-semibold">Suggest Improvements</h2>
            <textarea rows={8} placeholder="Share your ideas..." className="w-full px-4 py-4 border border-gray-300 rounded-2xl" />
            <button className="w-full py-4 mt-6 font-semibold text-white bg-green-600 rounded-xl">Send Suggestion</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Support;