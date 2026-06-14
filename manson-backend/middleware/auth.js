// middleware/auth.js
const jwt = require('jsonwebtoken');

// ✅ FIXED: Standardized fallback string across ALL files to ensure uniform signatures
const JWT_SECRET_FALLBACK = process.env.JWT_SECRET || 'your-secret-key-change-me';

/**
 * Authentication Middleware - Verifies JWT Token
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Token is missing.'
      });
    }

    // Verify token using standardized security string
    const decoded = jwt.verify(token, JWT_SECRET_FALLBACK);

    // Attach user info to request (standardized naming matching routes/auth.js token payloads)
    req.user = {
      id: decoded.id || decoded.user_id,
      staff_id: decoded.staff_id,
      national_id: decoded.national_id || decoded.idNumber,
      
      firstName: decoded.firstName || decoded.first_name,
      surname: decoded.surname,
      email: decoded.email,
      phone: decoded.phone,
      // Safely normalizes role casing to eliminate runtime verification typos
      role: decoded.role ? decoded.role.toLowerCase() : null,
      
      // Optional fields
      dob: decoded.dob,
      isVerified: decoded.isVerified,
      
      // Location/Deployment context mapping
      zone: decoded.zone,
      county: decoded.county,
      site_id: decoded.site_id || decoded.default_site_id,
    };

    // Remove null/undefined values for cleanliness
    Object.keys(req.user).forEach(key => {
      if (req.user[key] === undefined || req.user[key] === null) {
        delete req.user[key];
      }
    });

    next();
  } catch (error) {
    console.error('❌ Auth Error:', error.message);

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.'
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Please login again.'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Authentication failed.'
    });
  }
};

/**
 * Role-based Authorization Middleware
 * Example usage: router.get('/admin-only', authenticate, authorize('admin', 'director'), (req, res) => { ... })
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User role not found.'
      });
    }

    const userRole = req.user.role.toLowerCase();
    const roles = allowedRoles.map(role => role.toLowerCase());

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This action requires one of these roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
};

/**
 * Account Verification Route Guard (Checks if admin verification profile flag is checked)
 */
const requireVerified = (req, res, next) => {
  if (!req.user || req.user.isVerified === false) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your account to continue.'
    });
  }
  next();
};

module.exports = {
  authenticate,
  authorize,
  requireVerified
};