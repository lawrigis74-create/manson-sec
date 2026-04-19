// src/services/TicketService.js

const TICKETS_KEY = 'autoguard_tickets';

// Get all tickets
export const getAllTickets = () => {
  const tickets = localStorage.getItem(TICKETS_KEY);
  return tickets ? JSON.parse(tickets) : [];
};

// Submit a new ticket
export const submitTicket = (ticketData, user) => {
  const tickets = getAllTickets();

  const newTicket = {
    id: `TKT-${Date.now().toString().slice(-8)}`,
    ticketId: `TKT-${Date.now().toString().slice(-6)}`,
    subject: ticketData.subject,
    category: ticketData.category,
    message: ticketData.message,
    status: 'Open',           // Open, In Progress, Resolved, Closed
    priority: 'Medium',
    createdAt: new Date().toISOString(),
    createdBy: user?.name || 'Anonymous User',
    userId: user?.id || null,
    responses: []             // Admin replies will go here later
  };

  tickets.unshift(newTicket); // Add to top
  localStorage.setItem(TICKETS_KEY, JSON.stringify(tickets));

  return newTicket;
};

// Update ticket status (for Admin)
export const updateTicketStatus = (ticketId, newStatus) => {
  const tickets = getAllTickets();
  const updated = tickets.map(ticket =>
    ticket.id === ticketId ? { ...ticket, status: newStatus } : ticket
  );
  localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
  return updated;
};

// Get tickets by user (for "My Tickets" later)
export const getUserTickets = (userId) => {
  return getAllTickets().filter(t => t.userId === userId);
};