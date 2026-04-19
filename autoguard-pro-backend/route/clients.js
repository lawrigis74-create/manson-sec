// backend/routes/clients.js

const express = require('express');
const router = express.Router();
const pool = require('../config/db');           // Adjust path if needed
const bcrypt = require('bcryptjs');

// Middleware (uncomment if you have JWT protection)
const { protect } = require('../middleware/authMiddleware');

// ==================== GET ALL CLIENTS ====================
router.get('/clients', protect, async (req, res) => {
  try {
    const [clients] = await pool.query(`
      SELECT 
        site_id,
        company_name,
        contact_name,
        email,
        phone,
        primary_phone,
        address,
        property_location,
        latitude,
        longitude,
        role,
        status,
        created_at,
        updated_at
      FROM clients
      ORDER BY created_at DESC
    `);

    res.json(clients);
  } catch (error) {
    console.error('Error fetching clients:', error);
    res.status(500).json({ 
      message: 'Failed to fetch clients from database',
      error: error.message 
    });
  }
});

// ==================== REGISTER NEW CLIENT ====================
router.post('/clients/register', protect, async (req, res) => {
  const {
    company_name,
    contact_name,
    email,
    phone,
    primary_phone,
    address,
    property_location,
    latitude,
    longitude,
    password,
    role = 'client',
    status = 'active'
  } = req.body;

  try {
    // Validation
    if (!company_name || !contact_name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Missing required fields: company_name, contact_name, email, phone, password' });
    }

    // Check if email already exists
    const [existing] = await pool.query(
      'SELECT site_id FROM clients WHERE email = ?', 
      [email.toLowerCase()]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: 'A client with this email already exists' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert new client
    const [result] = await pool.query(`
      INSERT INTO clients 
      (Site_id, company_name, contact_name, email, phone, primary_phone, address, 
       property_location, latitude, longitude, password, role, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      site_id.trim(),
      company_name.trim(),
      contact_name.trim(),
      email.toLowerCase().trim(),
      phone.trim(),
      primary_phone ? primary_phone.trim() : phone.trim(),
      address ? address.trim() : null,
      property_location.trim(),
      latitude ? parseFloat(latitude) : null,
      longitude ? parseFloat(longitude) : null,
      hashedPassword,
      role,
      status
    ]);

    // Fetch the newly created client with site_id
    const [newClient] = await pool.query(`
      SELECT 
        site_id, company_name, contact_name, email, phone, 
        property_location, status, created_at
      FROM clients 
      WHERE id = ?
    `, [result.insertId]);

    res.status(201).json({
      message: 'Client registered successfully',
      ...newClient[0]
    });

  } catch (error) {
    console.error('Client registration error:', error);
    res.status(500).json({ 
      message: 'Failed to register new client',
      error: error.message 
    });
  }
});

// ==================== DELETE CLIENT ====================
router.delete('/clients/:site_id', protect, async (req, res) => {
  const { site_id } = req.params;

  try {
    const [result] = await pool.query(
      'DELETE FROM clients WHERE site_id = ?', 
      [site_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Client not found' });
    }

    res.json({ 
      message: 'Client deleted successfully',
      site_id 
    });
  } catch (error) {
    console.error('Error deleting client:', error);
    res.status(500).json({ 
      message: 'Failed to delete client',
      error: error.message 
    });
  }
});

// ==================== GET SINGLE CLIENT (Useful for future Edit feature) ====================
router.get('/clients/:site_id', protect, async (req, res) => {
  const { site_id } = req.params;

  try {
    const [client] = await pool.query(`
      SELECT 
        site_id, company_name, contact_name, email, phone, primary_phone,
        address, property_location, latitude, longitude, role, status, 
        created_at, updated_at
      FROM clients 
      WHERE site_id = ?
    `, [site_id]);

    if (client.length === 0) {
      return res.status(404).json({ message: 'Client not found' });
    }

    res.json(client[0]);
  } catch (error) {
    console.error('Error fetching single client:', error);
    res.status(500).json({ message: 'Failed to fetch client details' });
  }
});

module.exports = router;