// routes/leaves.js
const express = require('express');
const router = express.Router();
const pool = require('../config/db');            // MySQL2 promise pool
const { authenticate } = require('../middleware/auth');

// ================================================================
// HELPER: normalise a raw DB leave row for the front-end
// ================================================================
const formatLeave = (row) => ({
  ...row,
  start_date: row.start_date ? new Date(row.start_date).toISOString().split('T')[0] : '',
  end_date:   row.end_date   ? new Date(row.end_date).toISOString().split('T')[0]   : '',
});

// ================================================================
// 1. GET SCOPED LEAVE LOG RECORDS  –  GET /api/leaves
// ================================================================
router.get('/', authenticate, async (req, res) => {
  try {
    const { staff_id, role, shift } = req.user;
    const cleanRole = (role || '').toLowerCase().trim();

    let query  = '';
    let params = [];

    if (cleanRole === 'director' || cleanRole === 'admin') {
      query = `
        SELECT l.id, l.staff_id, l.leave_type, l.start_date, l.end_date,
               l.status, l.reason, l.created_at, l.updated_at,
               CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS staff_name,
               u.role AS staff_role
        FROM leaves l
        LEFT JOIN users u ON l.staff_id = u.staff_id
        ORDER BY l.id DESC`;
    } else if (cleanRole === 'supervisor') {
      query = `
        SELECT l.id, l.staff_id, l.leave_type, l.start_date, l.end_date,
               l.status, l.reason, l.created_at, l.updated_at,
               CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS staff_name,
               u.role AS staff_role, u.shift AS shift_type
        FROM leaves l
        LEFT JOIN users u ON l.staff_id = u.staff_id
        WHERE l.staff_id = ?
           OR (LOWER(u.role) = 'guard' AND LOWER(u.shift) = LOWER(?))
        ORDER BY l.id DESC`;
      params = [staff_id, shift];
    } else {
      query = `
        SELECT l.id, l.staff_id, l.leave_type, l.start_date, l.end_date,
               l.status, l.reason, l.created_at, l.updated_at,
               CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS staff_name,
               u.role AS staff_role
        FROM leaves l
        LEFT JOIN users u ON l.staff_id = u.staff_id
        WHERE l.staff_id = ?
        ORDER BY l.id DESC`;
      params = [staff_id];
    }

    const [records] = await pool.query(query, params);
    return res.status(200).json(records.map(formatLeave));
  } catch (error) {
    console.error('Leave log retrieval error:', error);
    return res.status(500).json({ message: 'Failed to fetch leave records.', error: error.message });
  }
});

// ================================================================
// 2. LOG NEW LEAVE REQUEST  –  POST /api/leaves
// ================================================================
router.post('/', authenticate, async (req, res) => {
  try {
    const { start_date, end_date, reason, leave_type } = req.body;
    let targetStaffId = req.body.staff_id;

    const { staff_id: loggedInId, role } = req.user;
    const cleanRole = (role || '').toLowerCase().trim();

    if (cleanRole !== 'admin' && cleanRole !== 'director') {
      targetStaffId = loggedInId;
    } else if (!targetStaffId) {
      return res.status(400).json({ message: 'Administrative filing requires a target Staff ID.' });
    }

    const finalStaffId = String(targetStaffId).trim();

    if (!start_date || !end_date) {
      return res.status(400).json({ message: 'Start date and end date are required.' });
    }

    if (!leave_type) {
      return res.status(400).json({ message: 'Leave type is required.' });
    }

    if (new Date(start_date) > new Date(end_date)) {
      return res.status(400).json({ message: 'Start date cannot be after end date.' });
    }

    const [result] = await pool.query(
      `INSERT INTO leaves (staff_id, leave_type, start_date, end_date, reason, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [finalStaffId, leave_type, start_date, end_date, reason || null]
    );

    return res.status(201).json({
      message: 'Leave request successfully submitted.',
      id: result.insertId,
    });
  } catch (error) {
    console.error('Leave insertion error:', error);
    return res.status(500).json({ message: 'Failed to submit leave request.', error: error.message });
  }
});

// ================================================================
// 3. ALTER REQUEST STATUS  –  PATCH /api/leaves/:id
// ================================================================
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const { staff_id: reviewerId, role: reviewerRole, shift: reviewerShift } = req.user;
    const cleanRole = (reviewerRole || '').toLowerCase().trim();

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: "Status must be 'Approved' or 'Rejected'." });
    }

    if (cleanRole !== 'admin' && cleanRole !== 'director' && cleanRole !== 'supervisor') {
      return res.status(403).json({ message: 'Insufficient privileges to action leave requests.' });
    }

    const [records] = await pool.query(
      `SELECT l.*, u.role AS staff_role, u.shift AS staff_shift
       FROM leaves l
       LEFT JOIN users u ON l.staff_id = u.staff_id
       WHERE l.id = ?`,
      [id]
    );

    if (records.length === 0) {
      return res.status(404).json({ message: 'Leave record not found.' });
    }

    const leave = records[0];

    if (cleanRole === 'supervisor') {
      const isSelfRequest  = leave.staff_id === reviewerId;
      const isTargetGuard  = (leave.staff_role || '').toLowerCase().trim() === 'guard';
      const matchesShift   = (leave.staff_shift || '').toLowerCase().trim() === (reviewerShift || '').toLowerCase().trim();

      if (isSelfRequest || !isTargetGuard || !matchesShift) {
        return res.status(403).json({
          message: 'Cross-shift authorization restriction: you may only action guard leave requests within your assigned shift.',
        });
      }
    }

    await pool.query('UPDATE leaves SET status = ? WHERE id = ?', [status, id]);

    return res.status(200).json({ message: `Leave request ${status.toLowerCase()} successfully.` });
  } catch (error) {
    console.error('Leave status update error:', error);
    return res.status(500).json({ message: 'Failed to update leave status.', error: error.message });
  }
});

// ================================================================
// 4. DELETE LEAVE REQUEST  –  DELETE /api/leaves/:id
// ================================================================
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { staff_id, role } = req.user;
    const cleanRole = (role || '').toLowerCase().trim();

    const [records] = await pool.query('SELECT * FROM leaves WHERE id = ?', [id]);
    if (records.length === 0) {
      return res.status(404).json({ message: 'Leave record not found.' });
    }

    const leave = records[0];

    if (cleanRole !== 'admin' && cleanRole !== 'director') {
      if (leave.staff_id !== staff_id) {
        return res.status(403).json({ message: 'You can only delete your own leave requests.' });
      }
      if ((leave.status || '').toLowerCase() !== 'pending') {
        return res.status(403).json({ message: 'Only pending requests can be withdrawn.' });
      }
    }

    await pool.query('DELETE FROM leaves WHERE id = ?', [id]);
    return res.status(200).json({ message: 'Leave request deleted successfully.' });
  } catch (error) {
    console.error('Leave deletion error:', error);
    return res.status(500).json({ message: 'Failed to delete leave record.', error: error.message });
  }
});

// ================================================================
// 5. NEW: CLIENT SITE LEAVES  –  GET /api/client/site-leaves?site_id=XXX
//    Returns guards on leave for a specific client site
// ================================================================
router.get('/client/site-leaves', authenticate, async (req, res) => {
  try {
    const { role, site_id: userSiteId } = req.user;
    const cleanRole = (role || '').toLowerCase().trim();
    const requestedSiteId = req.query.site_id;

    // Only clients can access this route
    if (cleanRole !== 'client' && cleanRole !== 'site_client') {
      return res.status(403).json({ message: 'Access denied. Client role required.' });
    }

    // Use site_id from token if not provided in query
    const targetSiteId = requestedSiteId || userSiteId;

    if (!targetSiteId) {
      return res.status(400).json({ message: 'Site ID is required.' });
    }

    const query = `
      SELECT 
        l.id, 
        l.staff_id, 
        l.leave_type, 
        l.start_date, 
        l.end_date,
        l.status, 
        l.reason, 
        l.created_at,
        CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS guard_name,
        u.role AS staff_role
      FROM leaves l
      LEFT JOIN users u ON l.staff_id = u.staff_id
      WHERE u.site_id = ?
        AND LOWER(u.role) = 'guard'
        AND l.status IN ('Approved', 'Pending')   -- Show active and upcoming leaves
      ORDER BY l.start_date ASC`;

    const [records] = await pool.query(query, [targetSiteId]);

    return res.status(200).json(records.map(formatLeave));
  } catch (error) {
    console.error('Client site leaves error:', error);
    return res.status(500).json({ 
      message: 'Failed to fetch guards on leave for your site.', 
      error: error.message 
    });
  }
});

module.exports = router;