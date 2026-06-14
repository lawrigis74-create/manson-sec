// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// ─── helpers ────────────────────────────────────────────────────────────────

/**
 * Decode a JWT payload without a library.
 * Returns null if the token is malformed.
 */
const decodeJwt = (token) => {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
};

/**
 * Returns true if the JWT is present and not expired.
 */
const isTokenValid = (token) => {
  if (!token) return false;
  const decoded = decodeJwt(token);
  if (!decoded?.exp) return true; // no exp claim → treat as valid
  return decoded.exp * 1000 > Date.now();
};

// ─── provider ───────────────────────────────────────────────────────────────

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [token, setToken]     = useState(null);
  const [loading, setLoading] = useState(true); // ← starts TRUE until rehydrated

  // Rehydrate auth state from localStorage on first mount.
  // This runs ONCE. Until it completes, `loading` stays true so
  // ProtectedRoute never redirects prematurely.
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser  = localStorage.getItem('user');

    if (storedToken && storedUser) {
      // ✅ Check the token hasn't expired before restoring
      if (isTokenValid(storedToken)) {
        try {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
        } catch {
          console.error('AuthContext: Failed to parse stored user — clearing storage');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      } else {
        // Token expired → clear stale data so user is sent to login
        console.warn('AuthContext: Stored token is expired — clearing session');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }

    // ✅ Always mark loading done, whether we restored auth or not
    setLoading(false);
  }, []);

  // ─── auth actions ──────────────────────────────────────────────────────────

  const login = async (credentials) => {
    const response = await fetch('http://localhost:5001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Login failed');

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);

    return data;
  };

  const loginWithToken = useCallback((userData, newToken) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

  // ─── context value ─────────────────────────────────────────────────────────

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      loginWithToken,
      logout,
      isAuthenticated: !!token && !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
