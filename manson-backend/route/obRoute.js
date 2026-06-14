// routes/obRoute.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const jwt = require('jsonwebtoken');

// Multer Setup
const storage = multer.diskStorage({
  destination: 'uploads/ob/',
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ====================== AUTH MIDDLEWARE ======================
const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: No token' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('JWT Error:', err.message);
    return res.status(403).json({ message: 'Invalid token' });
  }
};

// ====================== SUBMIT OB ======================
router.post('/submit', authenticateJWT, upload.single('image'), async (req, res) => {
  try {
    const { staff_id, site_id, shift_type, latitude, longitude, description } = req.body;
    const dbPool = req.app.get('dbPool');

    const isLate =
      (new Date().getHours() === 6 || new Date().getHours() === 18) &&
      new Date().getMinutes() > 30;
    const image_url = req.file ? `/uploads/ob/${req.file.filename}` : null;

    await dbPool.execute(
      `INSERT INTO ob_reports 
        (staff_id, site_id, shift_type, latitude, longitude, description, image_url, is_late, device_info)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        staff_id,
        site_id,
        shift_type || 'Day',
        latitude || 0,
        longitude || 0,
        description,
        image_url,
        isLate,
        req.headers['user-agent'],
      ]
    );

    res.status(201).json({ message: 'OB submitted successfully' });
  } catch (err) {
    console.error('Submit Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ====================== GET SITES ======================
router.get('/sites', authenticateJWT, async (req, res) => {
  try {
    const dbPool = req.app.get('dbPool');
    const [rows] = await dbPool.execute(
      `SELECT site_id, site_name, zone, county, region
       FROM sites ORDER BY region, county, site_name`
    );
    res.json(rows);
  } catch (err) {
    console.error('Sites Error:', err);
    res.status(500).json({ message: 'Failed to fetch sites' });
  }
});

// ====================== GET REPORTS ======================
// Now supports: date range, search, role-based filtering
// Returns staffName (joined), location (aliased from site_id), createdAt (aliased from report_time)
router.get('/reports', authenticateJWT, async (req, res) => {
  try {
    const dbPool = req.app.get('dbPool');
    const { role, staff_id: userStaffId, site_id: userSiteId } = req.user || {};

    // ── Date range params dynamically mapped to avoid historical baseline drops ──
    const today = new Date().toISOString().split('T')[0];
    const defaultStart = '2024-04-01';
    let { startDate, endDate, search } = req.query;
    
    if (!startDate || startDate < defaultStart) startDate = defaultStart;
    if (!endDate   || endDate   > today)      endDate   = today;
    if (startDate  > endDate)                  startDate = defaultStart;

    const params = [];

    // ── Base query: JOIN users to get the full staff name ──
    let query = `
      SELECT
        obr.id,
        obr.staff_id,
        CONCAT(u.first_name, ' ', u.surname)  AS staffName,
        obr.site_id                            AS location,
        obr.shift_type,
        obr.description,
        obr.is_late,
        obr.status,
        obr.image_url,
        obr.report_time                        AS createdAt
      FROM ob_reports obr
      LEFT JOIN users u ON obr.staff_id = u.staff_id
      WHERE DATE(obr.report_time) >= ?
        AND DATE(obr.report_time) <= ?
    `;
    params.push(startDate, endDate);

    // ── Role-based row filtering ──
    const normalizedRole = (role || '').toLowerCase();
    if (normalizedRole === 'guard') {
      query += ' AND obr.staff_id = ?';
      params.push(userStaffId);
    } else if (normalizedRole === 'supervisor') {
      query += ' AND obr.site_id = ?';
      params.push(userSiteId);
    }
    // Director / Admin — see all rows

    // ── Search filter (description, site_id, staff_id, or staff full name) ──
    if (search && search.trim() !== '') {
      query += `
        AND (
          obr.description LIKE ?
          OR obr.site_id  LIKE ?
          OR obr.staff_id LIKE ?
          OR CONCAT(u.first_name, ' ', u.surname) LIKE ?
        )
      `;
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    query += ' ORDER BY obr.report_time DESC';

    const [rows] = await dbPool.execute(query, params);

    res.json({
      success: true,
      data: rows,
    });
  } catch (err) {
    console.error('Reports Error:', err);
    res.status(500).json({ message: 'Failed to fetch reports', error: err.message });
  }
});

module.exports = router;