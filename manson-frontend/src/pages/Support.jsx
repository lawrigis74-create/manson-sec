// src/pages/Support.jsx
import React, { useState } from 'react';
import { MessageSquare, Phone, Mail, Lightbulb, Send, CheckCircle } from 'lucide-react';

const Support = () => {
  const [activeTab, setActiveTab] = useState('submit');
  const [formData, setFormData] = useState({
    subject: '',
    category: 'technical',
    priority: 'medium',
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

    // Simulate API call
    setTimeout(() => {
      const ticket = {
        ticketId: `TKT-${Date.now().toString().slice(-6)}`,
        ...formData,
        status: 'Open',
        date: new Date().toLocaleDateString()
      };
      
      setNewTicket(ticket);
      setSubmitSuccess(true);
      setIsSubmitting(false);

      // Auto reset after 6 seconds
      setTimeout(() => {
        setFormData({ 
          subject: '', 
          category: 'technical', 
          priority: 'medium', 
          message: '' 
        });
        setSubmitSuccess(false);
        setNewTicket(null);
      }, 6000);
    }, 1200);
  };

  const tabs = [
    { id: 'submit', label: 'Submit Ticket', icon: MessageSquare },
    { id: 'customer', label: 'Customer Service', icon: Phone },
    { id: 'improvements', label: 'Suggestions', icon: Lightbulb },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">
      <div className="max-w-4xl px-6 pt-8 mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-green-900">Support Center</h1>
          <p className="mt-2 text-lg text-green-700">
            Get help • Submit issues • Share feedback
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8 border-b border-green-200">
          <div className="flex gap-8 pb-px overflow-x-auto hide-scroll">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-6 py-4 font-semibold text-sm transition-all border-b-2 -mb-px whitespace-nowrap
                    ${activeTab === tab.id 
                      ? 'border-green-700 text-green-800' 
                      : 'border-transparent text-green-600 hover:text-green-800'
                    }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit Ticket Tab */}
        {activeTab === 'submit' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            {submitSuccess && newTicket ? (
              <div className="py-16 text-center">
                <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full">
                  <CheckCircle className="w-12 h-12 text-green-700" />
                </div>
                <h2 className="mb-3 text-3xl font-semibold text-green-900">
                  Ticket Submitted Successfully!
                </h2>
                <p className="mb-2 font-mono text-xl text-green-700">
                  Ticket ID: <strong>{newTicket.ticketId}</strong>
                </p>
                <p className="max-w-md mx-auto mt-6 text-green-600">
                  Our support team has received your request.<br />
                  You should receive a response within <strong>24 hours</strong>.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-8">
                <div>
                  <label className="block mb-2 text-sm font-semibold text-green-700">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    placeholder="e.g. Unable to clock in at site"
                    className="w-full px-5 py-4 transition bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {/* Category */}
                  <div>
                    <label className="block mb-2 text-sm font-semibold text-green-700">Category</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full px-5 py-4 bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600"
                    >
                      <option value="technical">Technical Issue</option>
                      <option value="account">Account / Login</option>
                      <option value="guard">Guard Related</option>
                      <option value="billing">Billing & Payments</option>
                      <option value="advances">Staff Advances</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Priority */}
                  <div>
                    <label className="block mb-2 text-sm font-semibold text-green-700">
                      Priority <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleInputChange}
                      className="w-full px-5 py-4 bg-white border border-green-200 rounded-2xl focus:outline-none focus:border-green-600"
                      required
                    >
                      <option value="low">Low - General Inquiry</option>
                      <option value="medium">Medium - Important</option>
                      <option value="high">High - Urgent</option>
                      <option value="urgent">Urgent - Critical Issue</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block mb-2 text-sm font-semibold text-green-700">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    rows="7"
                    placeholder="Please describe the issue or request in detail..."
                    className="w-full px-5 py-4 bg-white border border-green-200 rounded-3xl focus:outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600 resize-y min-h-[180px]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-3 py-4 text-lg font-semibold bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white rounded-2xl transition-all active:scale-[0.985]"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 rounded-full border-white/30 border-t-white animate-spin" />
                      Submitting Ticket...
                    </>
                  ) : (
                    <>
                      Submit Ticket
                      <Send className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Customer Service Tab */}
        {activeTab === 'customer' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            <div className="flex items-center gap-4 mb-8">
              <Phone className="w-8 h-8 text-green-700" />
              <h2 className="text-3xl font-semibold text-green-900">Customer Service</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="p-6 border border-green-100 bg-green-50 rounded-2xl">
                <Mail className="mb-4 text-green-700 w-7 h-7" />
                <h3 className="mb-1 text-lg font-semibold">Email Support</h3>
                <a href="mailto:supportmanson@gmail.com" className="text-green-700 hover:underline">
                  supportmanson@gmail.com
                </a>
              </div>

              <div className="p-6 border border-green-100 bg-green-50 rounded-2xl">
                <Phone className="mb-4 text-green-700 w-7 h-7" />
                <h3 className="mb-1 text-lg font-semibold">Phone Support</h3>
                <a href="tel:+254728351823" className="text-green-700 hover:underline">
                  +254 728 351 823
                </a>
              </div>
            </div>

            <div className="p-6 mt-8 border border-green-100 bg-green-50 rounded-2xl">
              <p className="font-medium">Alternative Email:</p>
              <a href="mailto:info@mansonsurv.co.ke" className="text-green-700 hover:underline">
                info@mansonsurv.co.ke
              </a>
              <p className="mt-6 text-sm text-green-600">
                Our team typically responds within 24 hours during business days.
              </p>
            </div>
          </div>
        )}

        {/* Suggestions Tab */}
        {activeTab === 'improvements' && (
          <div className="p-8 bg-white border border-green-100 shadow-sm rounded-3xl md:p-10">
            <div className="flex items-center gap-4 mb-8">
              <Lightbulb className="w-8 h-8 text-green-700" />
              <h2 className="text-3xl font-semibold text-green-900">Suggest Improvements</h2>
            </div>

            <p className="mb-6 text-green-600">
              Help us make the system better. Your feedback matters.
            </p>

            <textarea
              rows={8}
              placeholder="Share your ideas, feature requests, or areas for improvement..."
              className="w-full px-5 py-4 bg-white border border-green-200 rounded-3xl focus:outline-none focus:border-green-600 resize-y min-h-[200px]"
            />

            <button className="mt-8 w-full py-4 text-lg font-semibold bg-green-700 hover:bg-green-800 text-white rounded-2xl transition-all active:scale-[0.985]">
              Send Suggestion
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Support;