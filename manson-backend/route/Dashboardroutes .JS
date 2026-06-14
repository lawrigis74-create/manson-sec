// ============================================================
// routes/guardsRoute.js
// GET /api/guards?site_id=xxx&client_id=xxx
// Returns users with role='guard' joined to their assignments
// ============================================================
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

router.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
  next();
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { site_id, client_id } = req.query;
    const params = [];

    // Join users → assignments; filter by default_site_id or client_Location
    let sql = `
      SELECT
        u.staff_id,
        u.first_name,
        u.surname,
        u.phone,
        u.email,
        u.national_id,
        u.gender,
        u.status,
        u.is_active,
        u.shift_type,
        u.zone,
        u.default_site_id,
        u.profile_picture,
        u.created_at,
        a.zone        AS assignment_zone,
        a.county      AS assignment_county,
        a.shift_type  AS assignment_shift,
        a.contract_start,
        a.contract_end,
        a.status      AS assignment_status
      FROM users u
      LEFT JOIN assignments a ON a.staff_id = u.staff_id
      WHERE u.role = 'guard'
    `;

    if (site_id) {
      sql += ` AND u.default_site_id = ?`;
      params.push(site_id);
    }

    sql += ` ORDER BY u.first_name ASC`;

    const [rows] = await req.dbPool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Guards error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch guards' });
  }
});

module.exports = router;


// ============================================================
// routes/incidentsRoute.js  (CLIENT-FACING — read only)
// GET /api/incidents?site_id=xxx
// ============================================================
// const express = require('express');
// const router = express.Router();
// const { authenticate } = require('../middleware/auth');

// router.use((req, res, next) => {
//   req.dbPool = req.app.get('dbPool');
//   if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
//   next();
// });

// router.get('/', authenticate, async (req, res) => {
//   try {
//     const { site_id, search } = req.query;
//     const params = [];

//     let sql = `
//       SELECT
//         i.id, i.title, i.description, i.incident_type,
//         i.location, i.incident_date, i.reported_by,
//         i.severity, i.status, i.created_at,
//         CONCAT(u.first_name, ' ', u.surname) AS reported_by_name
//       FROM incidents i
//       LEFT JOIN users u ON u.staff_id = i.reported_by
//       WHERE 1=1
//     `;

//     if (site_id) {
//       sql += ` AND i.location LIKE ?`;   // adjust if you add a site_id FK to incidents later
//       params.push(`%${site_id}%`);
//     }

//     if (search) {
//       sql += ` AND (i.title LIKE ? OR i.incident_type LIKE ? OR i.location LIKE ?)`;
//       params.push(`%${search}%`, `%${search}%`, `%${search}%`);
//     }

//     sql += ` ORDER BY i.incident_date DESC`;

//     const [rows] = await req.dbPool.query(sql, params);
//     res.json({ success: true, data: rows });
//   } catch (err) {
//     console.error('Incidents error:', err);
//     res.status(500).json({ success: false, message: 'Failed to fetch incidents' });
//   }
// });

// module.exports = router;
// NOTE: If you already have an incidents route, just make sure it:
//  1. Accepts ?site_id query param
//  2. JOINs users to get reported_by_name
//  3. Returns { success: true, data: [...] }


// ============================================================
// routes/shiftsRoute.js
// GET /api/shifts?site_id=xxx
// ============================================================
const shiftsRouter = express.Router();

shiftsRouter.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
  next();
});

shiftsRouter.get('/', authenticate, async (req, res) => {
  try {
    const { site_id } = req.query;
    const params = [];

    let sql = `
      SELECT
        s.shift_id,
        s.site_id,
        s.shift_date,
        s.start_time,
        s.end_time,
        s.shift_type,
        s.supervisor_staff_id,
        s.supervisor_name,
        s.is_all_sites,
        s.status,
        s.created_at,
        COUNT(sa.id) AS assigned_count
      FROM shifts s
      LEFT JOIN shift_assignments sa ON sa.shift_id = s.shift_id
      WHERE 1=1
    `;

    if (site_id) {
      sql += ` AND (s.site_id = ? OR s.is_all_sites = 1)`;
      params.push(site_id);
    }

    sql += ` GROUP BY s.shift_id ORDER BY s.shift_date DESC, s.start_time ASC`;

    const [rows] = await req.dbPool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Shifts error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch shifts' });
  }
});

module.exports = { shiftsRouter };


// ============================================================
// routes/visitorsRoute.js
// GET /api/visitors?site_id=xxx
// Uses visitor_logs table (correct table, not visitors)
// ============================================================
const visitorsRouter = express.Router();

visitorsRouter.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
  next();
});

visitorsRouter.get('/', authenticate, async (req, res) => {
  try {
    const { search } = req.query;
    const params = [];

    // visitor_logs does NOT have site_id — join to visitors table if needed
    // For now returns all logs; add site_id join to visitors if required
    let sql = `
      SELECT
        vl.id,
        vl.visitor_id,
        vl.visitor_name,
        vl.phone_number,
        vl.host_office,
        vl.purpose,
        vl.status,
        vl.check_in,
        vl.check_out,
        vl.created_at
      FROM visitor_logs vl
      WHERE 1=1
    `;

    if (search) {
      sql += ` AND (vl.visitor_name LIKE ? OR vl.purpose LIKE ? OR vl.host_office LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ` ORDER BY vl.check_in DESC`;

    const [rows] = await req.dbPool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Visitors error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch visitors' });
  }
});

module.exports = { visitorsRouter };


// ============================================================
// routes/applicationsRoute.js
// GET /api/applications
// Uses guard_applications table
// ============================================================
const applicationsRouter = express.Router();

applicationsRouter.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
  next();
});

applicationsRouter.get('/', authenticate, async (req, res) => {
  try {
    const { search, status } = req.query;
    const params = [];

    let sql = `
      SELECT
        id,
        first_name,
        last_name,
        id_number,
        email,
        phone_number,
        assigned_shift,
        guard_quantity,
        base_amount,
        total_amount,
        location_area,
        location_type,
        other_description,
        commencement_date,
        status,
        reviewed_by,
        reviewed_at,
        rejection_reason,
        created_at
      FROM guard_applications
      WHERE 1=1
    `;

    if (status) {
      sql += ` AND status = ?`;
      params.push(status);
    }

    if (search) {
      sql += ` AND (first_name LIKE ? OR last_name LIKE ? OR location_area LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ` ORDER BY created_at DESC`;

    const [rows] = await req.dbPool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Applications error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch applications' });
  }
});

module.exports = { applicationsRouter };


// ============================================================
// routes/siteRoute.js
// GET /api/site/:site_id  — returns single site info for header card
// ============================================================
const siteRouter = express.Router();

siteRouter.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');
  if (!req.dbPool) return res.status(500).json({ success: false, message: 'Database error' });
  next();
});

siteRouter.get('/:site_id', authenticate, async (req, res) => {
  try {
    const { site_id } = req.params;
    const [rows] = await req.dbPool.query(
      `SELECT site_id, site_name, zone, county, region, address, status FROM sites WHERE site_id = ?`,
      [site_id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Site not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('Site error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch site' });
  }
});

module.exports = { siteRouter };


// ============================================================
// server.js / app.js — REGISTER ALL ROUTES LIKE THIS:
// ============================================================
//
// const guardsRouter       = require('./routes/guardsRoute');
// const { shiftsRouter }   = require('./routes/shiftsRoute');
// const { visitorsRouter } = require('./routes/visitorsRoute');
// const { applicationsRouter } = require('./routes/applicationsRoute');
// const { siteRouter }     = require('./routes/siteRoute');
// const incidentsRouter    = require('./routes/incidentsRoute'); // your existing one
//
// app.use('/api/guards',       guardsRouter);
// app.use('/api/incidents',    incidentsRouter);
// app.use('/api/shifts',       shiftsRouter);
// app.use('/api/visitors',     visitorsRouter);
// app.use('/api/applications', applicationsRouter);
// app.use('/api/site',         siteRouter);
//
// ⚠️  Remove or rename any old /api/guard/applications route — it's now /api/applications
// ⚠️  Remove or rename any old /api/contracts route — contracts table doesn't exist yet