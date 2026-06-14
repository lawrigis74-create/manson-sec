import React, { useState, useEffect } from 'react';
import { getAllTickets, updateTicketStatus } from '../TicketService';

const AdminTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    setIsLoading(true);
    try {
      const allTickets = getAllTickets();
      setTickets(allTickets);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = (ticketId, newStatus) => {
    updateTicketStatus(ticketId, newStatus);
    loadTickets(); // Refresh list
  };

  const filteredTickets = tickets
    .filter(ticket =>
      ticket.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.createdBy?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter(ticket => filterStatus === 'All' || ticket.status === filterStatus);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open':
        return 'bg-red-100 text-red-700 border border-red-200';
      case 'In Progress':
        return 'bg-yellow-100 text-yellow-700 border border-yellow-200';
      case 'Resolved':
        return 'bg-green-100 text-green-700 border border-green-200';
      case 'Closed':
        return 'bg-gray-100 text-gray-600 border border-gray-200';
      default:
        return 'bg-gray-100 text-gray-600 border border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-green-800">Support Tickets</h1>
            <p className="text-green-700 mt-1">Manage and track all customer support requests</p>
          </div>
          <button
            onClick={loadTickets}
            disabled={isLoading}
            className="px-5 py-2.5 bg-white border border-green-200 hover:border-green-300 
                     text-green-800 rounded-xl font-medium flex items-center gap-2 
                     transition-all duration-200 hover:shadow-sm disabled:opacity-70"
          >
            {isLoading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <input
            type="text"
            placeholder="Search by subject or customer name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-5 py-3 bg-white border border-gray-200 rounded-2xl 
                     focus:outline-none focus:border-green-300 focus:ring-1 focus:ring-green-200
                     placeholder:text-gray-400"
          />
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-5 py-3 bg-white border border-gray-200 rounded-2xl 
                     focus:outline-none focus:border-green-300 text-green-800"
          >
            <option value="All">All Status</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-[#f8faf9] border-b border-gray-100">
                  <th className="px-6 py-5 text-left text-sm font-semibold text-green-800">Ticket ID</th>
                  <th className="px-6 py-5 text-left text-sm font-semibold text-green-800">Subject</th>
                  <th className="px-6 py-5 text-left text-sm font-semibold text-green-800">Submitted By</th>
                  <th className="px-6 py-5 text-left text-sm font-semibold text-green-800">Date</th>
                  <th className="px-6 py-5 text-left text-sm font-semibold text-green-800">Status</th>
                  <th className="px-6 py-5 text-left text-sm font-semibold text-green-800">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTickets.length > 0 ? (
                  filteredTickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-[#f8faf9] transition-colors">
                      <td className="px-6 py-5 font-mono text-sm text-green-700">
                        {ticket.ticketId}
                      </td>
                      <td className="px-6 py-5 font-medium">{ticket.subject}</td>
                      <td className="px-6 py-5 text-green-700">{ticket.createdBy}</td>
                      <td className="px-6 py-5 text-sm text-gray-600">
                        {new Date(ticket.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="px-6 py-5">
                        <span className={`inline-block px-4 py-1.5 text-xs font-semibold rounded-2xl ${getStatusColor(ticket.status)}`}>
                          {ticket.status}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <select
                          value={ticket.status}
                          onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                          className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm 
                                   focus:outline-none focus:border-green-400 cursor-pointer"
                        >
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-24 text-center">
                      <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        📭
                      </div>
                      <p className="text-xl font-medium text-green-800">No tickets found</p>
                      <p className="text-green-600 mt-1">Try adjusting your search or filter</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Results count */}
        {filteredTickets.length > 0 && (
          <p className="text-sm text-green-600 mt-4 text-center">
            Showing {filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>
    </div>
  );
};

export default AdminTickets;