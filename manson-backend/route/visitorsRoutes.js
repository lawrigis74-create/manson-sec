// routes/visitorsRoutes.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

router.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
  next();
});

// GET Visitors Log — filtered by site_id and/or client_id
router.get('/', authenticate, async (req, res) => {
  try {
    const { search, site_id, client_id } = req.query;

    let sql = `
      SELECT 
        id,
        visitor_name,
        id_number,
        phone,
        host_name,
        host_department,
        purpose,
        vehicle_reg,
        items_brought,
        site_id,
        client_id,
        guard_id,
        check_in_time,
        check_out_time,
        status,
        created_at
      FROM visitors
      WHERE 1=1
    `;

    const params = [];

    if (site_id) {
      sql += ` AND site_id = ?`;
      params.push(site_id);
    }

    if (client_id) {
      sql += ` AND client_id = ?`;
      params.push(client_id);
    }

    if (search) {
      sql += ` AND (visitor_name LIKE ? OR purpose LIKE ? OR host_name LIKE ? OR host_department LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ` ORDER BY check_in_time DESC`;

    const [records] = await req.dbPool.query(sql, params);

    res.json({ success: true, data: records });

  } catch (error) {
    console.error("Visitors Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch visitors" });
  }
});

module.exports = router;