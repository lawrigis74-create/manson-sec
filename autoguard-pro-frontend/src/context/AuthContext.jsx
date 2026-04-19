// src/context/AuthContext.jsx
import { createContext, useState, useEffect, useCallback, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  // Load user data from token + backend
  const loadUser = useCallback(async (currentToken) => {
    if (!currentToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const decoded = jwtDecode(currentToken);

      // Check if token is expired
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        logout();
        return;
      }

      // Try to get full profile from backend
      const res = await axios.get('http://localhost:5001/api/profile', {
        headers: { Authorization: `Bearer ${currentToken}` },
      });

      setUser({
        ...res.data,
        name: `${res.data.first_name || ''} ${res.data.surname || ''}`.trim() || decoded.name || 'User',
        role: (res.data.role || decoded.role || 'user').toLowerCase(),
        user_id: res.data.user_id || decoded.user_id || decoded.id || decoded.sub,
      });

    } catch (error) {
      console.warn('Failed to load full profile, using token data:', error.message);

      // Fallback: Use data from JWT token
      try {
        const decoded = jwtDecode(currentToken);
        setUser({
          ...decoded,
          name: decoded.name || `${decoded.first_name || ''} ${decoded.surname || ''}`.trim() || 'User',
          role: (decoded.role || 'user').toLowerCase(),
          user_id: decoded.user_id || decoded.id || decoded.sub,
        });
      } catch (e) {
        console.error('Token decode failed');
        logout();
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load user when token changes
  useEffect(() => {
    loadUser(token);
  }, [token, loadUser]);

  // Updated login function (renamed from landingpage to login for clarity)
  const login = (newToken, userData = null) => {
    if (!newToken) return;

    localStorage.setItem('token', newToken);
    setToken(newToken);

    if (userData) {
      setUser(userData);           // Use data coming from login response if available
    }
  };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setIsLoading(false);
    window.location.replace('/landingpage');
  }, []);

  const isAuthenticated = !!token && !!user;

  const contextValue = {
    user,
    token,
    login,           // ← Updated name (better than "landingpage")
    logout,
    isAuthenticated,
    isLoading,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};