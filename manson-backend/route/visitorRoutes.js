// route/visitorRoutes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Adjust path if your db config is different

// Import authentication middleware (Fixed name matching middleware/auth.js)
const { authenticate } = require('../middleware/auth');

// GET /api/visitors - Fetch visitors with role-based access
router.get('/', authenticate, async (req, res) => {
  try {
    const { role, site_id } = req.user;   // Make sure your JWT contains these fields

    let query = `
      SELECT v.*, s.site_name 
      FROM visitors v
      LEFT JOIN sites s ON v.site_id = s.id
      WHERE 1=1
    `;
    const params = [];

    // Role-based filtering
    if (role === 'guard' || role === 'client') {
      query += ` AND v.site_id = ?`;
      params.push(site_id);
    }
    // Admins & Directors see all

    query += ` ORDER BY v.check_in_time DESC`;

    const [rows] = await db.execute(query, params);
    
    res.json(rows);
  } catch (error) {
    console.error('Error fetching visitors:', error);
    res.status(500).json({ message: 'Failed to fetch visitors' });
  }
});

// POST /api/visitors/checkin - Check in new visitor
router.post('/checkin', authenticate, async (req, res) => {
  const {
    visitor_name, id_number, phone, host_name,
    host_department, purpose, vehicle_reg, items_brought, site_id
  } = req.body;

  const guard_id = req.user.id || req.user.staff_id || req.user.national_id;

  if (!visitor_name || !host_name || !purpose || !site_id) {
    return res.status(400).json({ message: 'Visitor name, host, purpose and site are required' });
  }

  try {
    const query = `
      INSERT INTO visitors 
        (visitor_name, id_number, phone, host_name, host_department, 
         purpose, vehicle_reg, items_brought, site_id, guard_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `;

    const [result] = await db.execute(query, [
      visitor_name,
      id_number || null,
      phone || null,
      host_name,
      host_department || null,
      purpose,
      vehicle_reg || null,
      items_brought || null,
      site_id,
      guard_id
    ]);

    res.status(201).json({
      message: 'Visitor checked in successfully',
      id: result.insertId
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ message: 'Failed to check in visitor' });
  }
});

// Optional: Check-out a visitor
router.put('/:id/checkout', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.execute(
      `UPDATE visitors 
       SET check_out_time = CURRENT_TIMESTAMP, 
           status = 'completed' 
       WHERE id = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Visitor not found' });
    }

    res.json({ message: 'Visitor checked out successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to check out visitor' });
  }
});

module.exports = router;