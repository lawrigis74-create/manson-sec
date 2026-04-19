// backend/routes/users.js

const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');

// ==================== DATABASE CONNECTION POOL ====================
// Best practice: Move this to a separate config/db.js file later
const pool = mysql.createPool({
  host: 'localhost',
  user: 'your_db_user',           // ← Change to your actual DB username
  password: 'your_db_password',   // ← Change to your actual DB password
  database: 'your_database_name', // ← Change to your actual database name
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
});

// GET /api/users - Returns all users + clients combined
router.get('/users', async (req, res) => {
  try {
    // Fetch internal staff users
    const [usersResult] = await pool.query(`
      SELECT id, name, role 
      FROM users 
      WHERE role IN ('director', 'general_manager', 'operational_manager', 
                     'supervisor', 'guard', 'receptionist', 'hr', 
                     'accountant', 'admin')
    `);

    // Fetch clients
    const [clientsResult] = await pool.query(`
      SELECT id, name, 'client' AS role 
      FROM clients
    `);

    // Combine both arrays
    const allUsers = [...usersResult, ...clientsResult];

    console.log(`✅ Fetched ${allUsers.length} contacts (${usersResult.length} users + ${clientsResult.length} clients)`);

    res.json(allUsers);   // Always return JSON
  } catch (error) {
    console.error('❌ Error fetching users and clients:', error);
    
    // Always return JSON even on error
    res.status(500).json({
      error: 'Database error',
      message: 'Failed to fetch users and clients',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Optional: GET /api/users/internal - Only staff users (if needed later)
router.get('/users/internal', async (req, res) => {
  try {
    const [usersResult] = await pool.query(`
      SELECT id, name, role 
      FROM users 
      WHERE role IN ('director', 'general_manager', 'operational_manager', 
                     'supervisor', 'guard', 'receptionist', 'hr', 
                     'accountant', 'admin')
    `);

    res.json(usersResult);
  } catch (error) {
    console.error('Error fetching internal users:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;