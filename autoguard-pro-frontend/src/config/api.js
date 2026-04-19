// src/config/api.js

const getApiBase = () => {
  let base = import.meta.env.VITE_API_URL || 'http://localhost:5001';
  
  // Remove trailing slashes
  base = base.replace(/\/+$/, '');
  
  // Remove /api if user accidentally added it in .env
  if (base.endsWith('/api')) {
    base = base.slice(0, -4);
  }

  return base;
};

const API_BASE = getApiBase();
const API_URL = `${API_BASE}/api`;

// ==================== IMPROVED FETCH HELPER ====================
const fetchWithAuth = async (url, options = {}) => {
  const token = options.token || localStorage.getItem('token');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...options,
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'No error message');
    throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const text = await response.text().catch(() => 'No body');
    throw new Error(`Expected JSON response but got ${contentType || 'unknown content-type'}. Response: ${text.substring(0, 300)}`);
  }

  return response.json();
};

// ==================== CLIENT API ====================
export const clientApi = {
  /**
   * Fetch all clients
   */
  getAllClients: async (token) => {
    try {
      const data = await fetchWithAuth(`${API_URL}/clients`, { token });
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Error fetching clients:", error);
      throw error;
    }
  },

  /**
   * Register a new client
   */
  registerClient: async (clientData, token) => {
    try {
      const data = await fetchWithAuth(`${API_URL}/clients/register`, {
        method: 'POST',
        body: JSON.stringify(clientData),
        token,
      });
      return data;
    } catch (error) {
      console.error("Error registering client:", error);
      throw error;
    }
  },

  /**
   * Delete a client by site_id
   */
  deleteClient: async (site_id, token) => {
    try {
      const data = await fetchWithAuth(`${API_URL}/clients/${site_id}`, {
        method: 'DELETE',
        token,
      });
      return data;
    } catch (error) {
      console.error("Error deleting client:", error);
      throw error;
    }
  },

  /**
   * Get single client (for future View/Edit functionality)
   */
  getClientById: async (site_id, token) => {
    try {
      return await fetchWithAuth(`${API_URL}/clients/${site_id}`, { token });
    } catch (error) {
      console.error("Error fetching client:", error);
      throw error;
    }
  },
};

// ==================== PROFILE API ====================
export const profileApi = {
  getProfile: async (token) => {
    try {
      const data = await fetchWithAuth(`${API_URL}/profile`, { token });
      return data;
    } catch (error) {
      console.error("Error fetching profile:", error);
      throw error;
    }
  },

  updateProfile: async (updateData, token) => {
    try {
      const data = await fetchWithAuth(`${API_URL}/profile`, {
        method: 'PUT',
        body: JSON.stringify(updateData),
        token,
      });
      return data;
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  },
};

// ==================== USERS & CLIENTS FOR MESSAGES ====================
export const userApi = {
  getAllUsersAndClients: async (token) => {
    try {
      const data = await fetchWithAuth(`${API_URL}/users`, { token });
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Error fetching users and clients:", error);
      throw error;
    }
  },

  getUsers: async (token) => {
    return fetchWithAuth(`${API_URL}/users`, { token });
  },

  getClients: async (token) => {
    return fetchWithAuth(`${API_URL}/clients`, { token });
  }
};

// ==================== HR DASHBOARD API ====================
export const hrApi = {
  getStats: async (token) => {
    return fetchWithAuth(`${API_URL}/hr/stats`, { token });
  },

  getRecentActivity: async (token) => {
    return fetchWithAuth(`${API_URL}/hr/recent-activity`, { token });
  },
};

// ==================== CHEQUE API ====================
export const chequeApi = {
  recordCheque: async (data, token) => {
    return fetchWithAuth(`${API_URL}/cheques/record`, {
      method: 'POST',
      body: JSON.stringify(data),
      token,
    });
  },

  getPendingCheques: async (token) => {
    return fetchWithAuth(`${API_URL}/cheques/pending`, { token });
  },

  getSubmittedCheques: async (token) => {
    return fetchWithAuth(`${API_URL}/cheques/submitted`, { token });
  },

  submitCheques: async (chequeIds, submittedBy, token) => {
    return fetchWithAuth(`${API_URL}/cheques/submit`, {
      method: 'POST',
      body: JSON.stringify({ chequeIds, submittedBy }),
      token,
    });
  },

  reviewCheque: async (id, role, token) => {
    return fetchWithAuth(`${API_URL}/cheques/review/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
      token,
    });
  },
};

// ==================== ENDPOINTS (for backward compatibility) ====================
export const endpoints = {
  clients: {
    register: `${API_URL}/clients/register`,
    list: `${API_URL}/clients`,
  },
  auth: {
    login: `${API_URL}/auth/login`,
  },
  advances: {
    list: `${API_URL}/advances`,
  },
  incidents: {
    list: `${API_URL}/incidents`,
    my: `${API_URL}/incidents/my`,
    create: `${API_URL}/incidents`,
  },
  hr: {
    stats: `${API_URL}/hr/stats`,
    recentActivity: `${API_URL}/hr/recent-activity`,
  },
  users: `${API_URL}/users`,
  clients: `${API_URL}/clients`,
  profile: `${API_URL}/profile`,
};

export default endpoints;