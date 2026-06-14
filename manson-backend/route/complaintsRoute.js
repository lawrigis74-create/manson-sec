// route/complaintsRoute.js  — add to your route/index.js as:
//   const complaintsRoutes = require('./complaintsRoute');
//   router.use('/complaints', complaintsRoutes);

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

router.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'DB error' });
  next();
});

// GET /api/complaints — fetch complaints for this client
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user?.site_id || req.user?.staff_id || req.user?.id;
    const [rows] = await req.dbPool.query(
      'SELECT * FROM complaints WHERE submitted_by = ? ORDER BY created_at DESC',
      [userId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /complaints error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch complaints' });
  }
});

// POST /api/complaints — submit a new complaint
router.post('/', authenticate, async (req, res) => {
  try {
    const { category, urgency, narrative } = req.body;
    const userId = req.user?.site_id || req.user?.staff_id || req.user?.id;

    if (!category || !narrative) {
      return res.status(400).json({ success: false, message: 'category and narrative are required' });
    }

    const [result] = await req.dbPool.query(
      `INSERT INTO complaints (submitted_by, category, urgency, narrative, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [userId, category, urgency || 'Medium', narrative]
    );

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      id: result.insertId
    });
  } catch (err) {
    console.error('POST /complaints error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit complaint' });
  }
});
// POST /api/complaints — updated to receive complete UI details 
router.post('/', authenticate, async (req, res) => {
  try {
    // Backend now accepts title and incidentDate explicitly
    const { title, category, urgency, incidentDate, description } = req.body;
    const userId = req.user?.site_id || req.user?.staff_id || req.user?.id;

    if (!title || !category || !description) {
      return res.status(400).json({ success: false, message: 'Title, category, and description are required' });
    }

    const [result] = await req.dbPool.query(
      `INSERT INTO complaints (submitted_by, title, category, urgency, incident_date, narrative, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [userId, title, category, urgency || 'Medium', incidentDate || null, description]
    );

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      id: result.insertId
    });
  } catch (err) {
    console.error('POST /complaints error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit complaint' });
  }
});
// GET /api/complaints/supervisor — fetch ALL complaints for management review
// Make sure your 'authenticate' middleware checks if the user has supervisor/admin privileges!
router.get('/supervisor', authenticate, async (req, res) => {
  try {
    // Optional: add a security check here if your req.user object includes roles
    // if (req.user.role !== 'supervisor') return res.status(403).json({ message: 'Unauthorized' });

    const [rows] = await req.dbPool.query(
      `SELECT * FROM complaints 
       ORDER BY 
         CASE WHEN status = 'pending' THEN 1 ELSE 2 END, 
         created_at DESC`
    );
    
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /complaints/supervisor error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch complaints for supervisor' });
  }
});
// PUT /api/complaints/:id/review — Allow supervisors to submit feedback and close tickets
router.put('/:id/review', authenticate, async (req, res) => {
  try {
    const complaintId = req.params.id;
    const { status, feedback } = req.body;

    // Validation
    if (!status || !feedback) {
      return res.status(400).json({ success: false, message: 'Status and feedback text are required.' });
    }

    const [result] = await req.dbPool.query(
      `UPDATE complaints 
       SET status = ?, supervisor_feedback = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [status, feedback.trim(), complaintId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Complaint record not found.' });
    }

    res.json({ success: true, message: 'Supervisor feedback saved successfully.' });
  } catch (err) {
    console.error('PUT /complaints/review error:', err);
    res.status(500).json({ success: false, message: 'Failed to save review feedback.' });
  }
});
module.exports = router;
