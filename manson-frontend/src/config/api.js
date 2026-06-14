// src/config/api.js - Final Updated Version (staff_id compatible)

const getApiBase = () => {
  let base = import.meta.env.VITE_API_URL || 'http://localhost:5001';
  
  base = base.replace(/\/+$/, '');
  if (base.endsWith('/api')) {
    base = base.slice(0, -4);
  }

  return base;
};

const API_BASE = getApiBase();
const API_URL = `${API_BASE}/api`;

// ==================== PUBLIC FETCH HELPER ====================
const fetchPublic = async (url, options = {}) => {
  const config = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  };

  console.log(`📤 [PUBLIC] ${config.method} ${url}`);

  const response = await fetch(url, config);

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'No error message');
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;

    try {
      const errorJson = JSON.parse(errorText);
      errorMessage += ` - ${errorJson.message || errorJson.error || JSON.stringify(errorJson)}`;
    } catch {
      if (errorText.includes('<!DOCTYPE html>') || errorText.includes('<html')) {
        errorMessage += ` - Server Error (Check backend console)`;
      } else {
        errorMessage += ` - ${errorText.substring(0, 300)}`;
      }
    }

    console.error('❌ API Error Response:', errorMessage);
    throw new Error(errorMessage);
  }

  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await response.json();
    console.log(`✅ [PUBLIC] Response from ${url}:`, data);
    return data;
  }

  const text = await response.text().catch(() => '');
  return text ? { message: text } : { success: true };
};

// ==================== AUTH API ====================
export const authApi = {
  login: async (credentials) => {
    try {
      console.log('🔑 Attempting login with credentials:', { email: credentials.email });

      const data = await fetchPublic(`${API_URL}/auth/login`, {
        method: 'POST',
        body: credentials,
      });

      console.log('✅ Login successful:', data);
      return data;
    } catch (error) {
      console.error("❌ Login error:", error.message);
      throw error;
    }
  },

  signup: async (userData) => {
    try {
      const data = await fetchPublic(`${API_URL}/auth/register`, {
        method: 'POST',
        body: userData,
      });
      return data;
    } catch (error) {
      console.error("❌ Signup error:", error.message);
      throw error;
    }
  },
};

// ==================== AUTHENTICATED FETCH HELPER ====================
export const fetchWithAuth = async (url, options = {}) => {
  const token = options.token || localStorage.getItem('token');

  if (!token) {
    throw new Error('No authentication token provided');
  }

  const config = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  };

  console.log(`📤 [AUTH] ${config.method} ${url}`);

  const response = await fetch(url, config);

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'No error message');
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;

    try {
      const errorJson = JSON.parse(errorText);
      errorMessage += ` - ${errorJson.message || errorJson.error || JSON.stringify(errorJson)}`;
    } catch {
      errorMessage += ` - ${errorText.substring(0, 200)}`;
    }

    console.error('❌ Auth API Error:', errorMessage);
    throw new Error(errorMessage);
  }

  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await response.json();
    console.log(`✅ [AUTH] Response from ${url}:`, data);
    return data;
  }

  return { success: true };
};

// ==================== PROFILE API - Fixed for staff_id ====================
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

  updateProfile: async (formData, token) => {
    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'No error message');
        throw new Error(`Profile update failed: ${response.status} - ${errorText}`);
      }

      return response.json();
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  },
};

// ==================== OTHER APIs ====================
export const userApi = {
  getAllUsers: async (token) => {
    const data = await fetchWithAuth(`${API_URL}/users`, { token });
    return Array.isArray(data) ? data : data.users || [];
  },
};

export const clientApi = {
  getAllClients: async (token) => {
    const data = await fetchWithAuth(`${API_URL}/clients`, { token });
    return Array.isArray(data) ? data : [];
  },
};

export const reportApi = {
  getReport: async (params = {}, token) => {
    const queryParams = new URLSearchParams({
      period: params.period || 'daily',
      type: params.type || 'daily-activity',
      from: params.from || '2026-04-01',
      to: params.to || '2026-04-20'
    }).toString();

    const data = await fetchWithAuth(`${API_URL}/reports?${queryParams}`, { token });
    
    return {
      reports: data.reports || (Array.isArray(data) ? data : []),
      chartData: data.chartData || [],
    };
  },
};

export const chequeApi = {
  recordCheque: async (data) => fetchWithAuth(`${API_URL}/cheques/record`, { method: 'POST', body: data }),
  getPendingCheques: async () => fetchWithAuth(`${API_URL}/cheques/pending`),
  getSubmittedCheques: async () => fetchWithAuth(`${API_URL}/cheques/submitted`),
  submitCheques: async (chequeIds, submittedBy) => 
    fetchWithAuth(`${API_URL}/cheques/submit`, { method: 'POST', body: { chequeIds, submittedBy } }),
  reviewCheque: async (id, reviewedBy) => 
    fetchWithAuth(`${API_URL}/cheques/${id}/review`, { method: 'POST', body: { reviewedBy } }),
};

// ==================== ENDPOINTS ====================
export const endpoints = {
  auth: { 
    login: `${API_URL}/auth/login`,
    register: `${API_URL}/auth/register`
  },
  users: `${API_URL}/users`,
  profile: `${API_URL}/profile`,
  reports: `${API_URL}/reports`,
  clients: `${API_URL}/clients`,
  cheques: `${API_URL}/cheques`,
};

export default endpoints;