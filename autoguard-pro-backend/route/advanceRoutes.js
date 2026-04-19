// route/advanceRoutes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Your database connection

// Middleware
const { protect } = require('../middleware/authMiddleware');

// POST - Submit Advance
router.post('/', protect, async (req, res) => {
  const { user_id, staffID, phone, amount, siteID, applicationDate, submittedBy, code } = req.body;

  try {
    // Prevent duplicate submission
    const [existing] = await db.query(
      'SELECT id FROM staff_advances WHERE user_id = ? AND status IN ("pending", "approved")',
      [user_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'You have already submitted an advance for this window.' });
    }

    const [result] = await db.query(
      `INSERT INTO staff_advances 
       (user_id, staffID, phone, amount, siteID, applicationDate, submittedBy, code, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [user_id, staffID, phone, amount, siteID, applicationDate, submittedBy, code]
    );

    const newApp = { id: result.insertId, ...req.body, status: 'pending', submittedAt: new Date() };

    req.io.emit('new-advance-application', newApp);

    res.status(201).json({ success: true, message: 'Advance submitted successfully', data: newApp });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET - All Advances (Director)
router.get('/', protect, async (req, res) => {
  try {
    const [advances] = await db.query('SELECT * FROM staff_advances ORDER BY submittedAt DESC');
    res.json(advances);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET - Check if user has applied
router.get('/user/:user_id', protect, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, status FROM staff_advances WHERE user_id = ? AND status IN ("pending", "approved")',
      [req.params.user_id]
    );
    res.json({ hasApplied: rows.length > 0 });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT - Approve
router.put('/:id/approve', protect, async (req, res) => {
  const { approvedBy, signature } = req.body;
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE staff_advances SET status = 'approved', approvedBy = ?, approvedAt = NOW(), signature = ? WHERE id = ?`,
      [approvedBy, signature, id]
    );
    req.io.emit('advance-approved');
    res.json({ success: true, message: 'Approved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve' });
  }
});

// PUT - Reject
router.put('/:id/reject', protect, async (req, res) => {
  const { rejectedBy, reason } = req.body;
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE staff_advances SET status = 'rejected', approvedBy = ?, rejectedReason = ?, approvedAt = NOW() WHERE id = ?`,
      [rejectedBy, reason, id]
    );
    req.io.emit('advance-approved');
    res.json({ success: true, message: 'Rejected successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject' });
  }
});

// NEW: Close Advance Window
router.post('/close-window', protect, async (req, res) => {
  try {
    // Log the action
    await db.query(
      `INSERT INTO advance_window_logs (action, performed_by, performed_at) VALUES ('closed', ?, NOW())`,
      [req.user?.name || 'HR']
    );

    req.io.emit('advance-window-closed');
    res.json({ success: true, message: 'Advance window closed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;