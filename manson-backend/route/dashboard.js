// routes/dashboard.js
const express = require('express');
const router  = express.Router();
const { authenticate } = require('../middleware/auth');

// Helper: get DB pool from app
const db = (req) => req.app.get('dbPool');

// ====================== TEST ======================
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Dashboard routes working!' });
});

// =============================================================
//  DIRECTOR STATS  –  GET /api/dashboard/director-stats
//  Pulls real counts from: users, assignments, incidents,
//  advances, shifts, leaves
// =============================================================
router.get('/director-stats', authenticate, async (req, res) => {
  try {
    const pool = db(req);
    const today = new Date().toISOString().split('T')[0];

    const [
      [staffRows],
      [deployedRows],
      [incidentRows],
      [advanceRows],
      [shiftRows],
      [payrollRows],
      [leaveRows],
      [approvalRows],
      [complianceRows],
    ] = await Promise.all([

      // 1. Total approved + active staff
      pool.query(`
        SELECT COUNT(*) AS totalStaff
        FROM users
        WHERE status = 'approved' AND is_active = 1
      `),

      // 2. Currently deployed (active assignments, contract not expired)
      pool.query(`
        SELECT COUNT(*) AS activeGuards
        FROM assignments
        WHERE status = 'active'
          AND (contract_end IS NULL OR contract_end >= ?)
      `, [today]),

      // 3. Incidents reported today
      pool.query(`
        SELECT COUNT(*) AS incidentsToday
        FROM incidents
        WHERE DATE(created_at) = ?
      `, [today]),

      // 4. Advances this month — count + total amount
      pool.query(`
        SELECT
          COUNT(*)                    AS pendingAdvances,
          COALESCE(SUM(amount), 0)    AS totalAdvances
        FROM advances
        WHERE MONTH(submittedAt) = MONTH(CURDATE())
          AND YEAR(submittedAt)  = YEAR(CURDATE())
      `),

      // 5. Shifts running today
      pool.query(`
        SELECT COUNT(*) AS shiftsRunning
        FROM shifts
        WHERE shift_date = ?
          AND LOWER(status) IN ('active', 'ongoing', 'assigned')
      `, [today]),

      // 6. Advances still pending (pending payrolls)
      pool.query(`
        SELECT COUNT(*) AS pendingPayrolls
        FROM advances
        WHERE LOWER(status) = 'pending'
      `),

      // 7. Staff on approved leave today
      pool.query(`
        SELECT COUNT(*) AS onLeave
        FROM leaves
        WHERE LOWER(status) = 'approved'
          AND ? BETWEEN start_date AND end_date
      `, [today]),

      // 8. Users awaiting HR approval
      pool.query(`
        SELECT COUNT(*) AS pendingApprovals
        FROM users
        WHERE LOWER(status) = 'pending'
      `),

      // 9. Compliance rate — approved+active vs total registered
      pool.query(`
        SELECT
          COUNT(*) AS totalRegistered,
          SUM(CASE WHEN status = 'approved' AND is_active = 1 THEN 1 ELSE 0 END) AS approvedActive
        FROM users
      `),
    ]);

    const totalStaff       = parseInt(staffRows[0].totalStaff)        || 0;
    const activeGuards     = parseInt(deployedRows[0].activeGuards)    || 0;
    const incidentsToday   = parseInt(incidentRows[0].incidentsToday)  || 0;
    const pendingAdvances  = parseInt(advanceRows[0].pendingAdvances)  || 0;
    const totalAdvances    = parseFloat(advanceRows[0].totalAdvances)  || 0;
    const shiftsRunning    = parseInt(shiftRows[0].shiftsRunning)      || 0;
    const pendingPayrolls  = parseInt(payrollRows[0].pendingPayrolls)  || 0;
    const onLeave          = parseInt(leaveRows[0].onLeave)            || 0;
    const pendingApprovals = parseInt(approvalRows[0].pendingApprovals)|| 0;

    const totalRegistered  = parseInt(complianceRows[0].totalRegistered) || 1;
    const approvedActive   = parseInt(complianceRows[0].approvedActive)  || 0;
    const complianceRate   = parseFloat(((approvedActive / totalRegistered) * 100).toFixed(1));

    res.json({
      success: true,
      data: {
        totalStaff,
        activeGuards,
        availableStaff: Math.max(0, totalStaff - activeGuards - onLeave),
        incidentsToday,
        pendingAdvances,
        totalAdvances,
        shiftsRunning,
        pendingPayrolls,
        onLeave,
        pendingApprovals,
        complianceRate,
      },
    });

  } catch (error) {
    console.error('❌ Director Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch director statistics',
      error: error.message,
    });
  }
});

// =============================================================
//  RECENT INCIDENTS  –  GET /api/dashboard/recent-incidents
//  Used by director & manager dashboard panels
// =============================================================
router.get('/recent-incidents', authenticate, async (req, res) => {
  try {
    const pool  = db(req);
    const limit = Math.min(parseInt(req.query.limit) || 5, 20);

    const [incidents] = await pool.query(`
      SELECT
        id,
        title,
        incident_type                             AS type,
        location,
        status,
        created_at,
        TIME_FORMAT(created_at, '%h:%i %p')       AS time
      FROM incidents
      ORDER BY created_at DESC
      LIMIT ?
    `, [limit]);

    res.json({ success: true, data: incidents || [] });

  } catch (error) {
    console.error('❌ Recent Incidents Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch recent incidents' });
  }
});

// =============================================================
//  GUARD ROUTES
// =============================================================

// GET /api/dashboard/clock  –  guard shift + attendance state
router.get('/clock', authenticate, async (req, res) => {
  try {
    const pool    = db(req);
    const staffId = req.user.staff_id || req.user.id;

    const [[shiftRows], [attRows]] = await Promise.all([
      pool.query(`
        SELECT
          s.shift_type   AS shiftType,
          s.start_time,
          s.end_time,
          s.status       AS shiftStatus,
          si.site_name   AS site
        FROM shifts s
        LEFT JOIN sites si ON s.site_id = si.id
        WHERE s.created_by = ?
          AND s.shift_date  = CURDATE()
        ORDER BY s.shift_id DESC
        LIMIT 1
      `, [staffId]),

      pool.query(`
        SELECT status, check_in, check_out
        FROM attendance
        WHERE staff_id = ? AND date = CURDATE()
        LIMIT 1
      `, [staffId]),
    ]);

    const shift = shiftRows[0] || null;
    const att   = attRows[0]   || null;

    const shiftTime = shift?.start_time && shift?.end_time
      ? `${shift.start_time.slice(0, 5)} - ${shift.end_time.slice(0, 5)}`
      : '18:00 - 06:00';

    res.json({
      success: true,
      data: {
        shift: {
          shiftType: shift?.shiftType || 'Night Shift',
          time:      shiftTime,
          site:      shift?.site || 'Westgate Mall',
          gate:      'Gate A',
        },
        attendance: {
          status:      att ? (att.check_out ? 'clocked_out' : 'clocked_in') : 'off_duty',
          clockInTime: att?.check_in ? att.check_in.slice(0, 5) : null,
        },
      },
    });

  } catch (error) {
    console.error('❌ Guard Clock Data Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch guard data' });
  }
});

// POST /api/dashboard/guard/clock  –  clock in / out
router.post('/guard/clock', authenticate, async (req, res) => {
  try {
    const pool    = db(req);
    const staffId = req.user.staff_id || req.user.id;
    const { action } = req.body;

    if (!['clock_in', 'clock_out'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Invalid action' });
    }

    const today = new Date().toISOString().split('T')[0];

    if (action === 'clock_in') {
      const [existing] = await pool.query(
        'SELECT id FROM attendance WHERE staff_id = ? AND date = ?',
        [staffId, today]
      );
      if (existing.length > 0) {
        return res.status(400).json({ success: false, message: 'Already clocked in today' });
      }
      await pool.query(`
        INSERT INTO attendance (staff_id, date, status, check_in, notes)
        VALUES (?, ?, 'present', CURTIME(), 'Clocked in via dashboard')
      `, [staffId, today]);

    } else {
      const [record] = await pool.query(
        'SELECT id, check_out FROM attendance WHERE staff_id = ? AND date = ? LIMIT 1',
        [staffId, today]
      );
      if (record.length === 0) {
        return res.status(400).json({ success: false, message: 'Please clock in first' });
      }
      if (record[0].check_out) {
        return res.status(400).json({ success: false, message: 'Already clocked out' });
      }
      await pool.query(`
        UPDATE attendance
        SET check_out = CURTIME(),
            notes     = CONCAT(IFNULL(notes, ''), ' | Clocked out via dashboard')
        WHERE staff_id = ? AND date = ?
      `, [staffId, today]);
    }

    res.json({ success: true, message: `Successfully ${action.replace('_', ' ')}ed!` });

  } catch (error) {
    console.error('❌ Clock Action Error:', error);
    res.status(500).json({ success: false, message: 'Failed to process clock action' });
  }
});

// =============================================================
//  SUPERVISOR STATS  –  GET /api/dashboard/supervisor
// =============================================================
router.get('/supervisor', authenticate, async (req, res) => {
  try {
    const pool  = db(req);
    const today = new Date().toISOString().split('T')[0];

    const [
      [assignedRows],
      [patrolRows],
      [incidentRows],
      [completedRows],
    ] = await Promise.all([

      // Guards on duty via shift_assignments (preferred)
      pool.query(`
        SELECT COUNT(DISTINCT sa.user_id) AS count
        FROM shift_assignments sa
        JOIN shifts s ON sa.shift_id = s.shift_id
        WHERE s.shift_date = CURDATE()
          AND LOWER(s.status) IN ('ongoing', 'active', 'assigned')
      `),

      // Active patrols today
      pool.query(`
        SELECT COUNT(*) AS count
        FROM patrol_reports
        WHERE LOWER(status) = 'active'
          AND DATE(created_at) = ?
      `, [today]),

      // Pending / open incidents
      pool.query(`
        SELECT COUNT(*) AS count
        FROM incidents
        WHERE LOWER(status) IN ('open', 'pending', 'in progress', 'new')
      `),

      // Shifts completed today
      pool.query(`
        SELECT COUNT(*) AS count
        FROM shifts
        WHERE shift_date = ?
          AND LOWER(status) = 'completed'
      `, [today]),
    ]);

    res.json({
      success:          true,
      guardsOnDuty:     parseInt(assignedRows[0].count)   || 0,
      activePatrols:    parseInt(patrolRows[0].count)     || 0,
      pendingIncidents: parseInt(incidentRows[0].count)   || 0,
      completedShifts:  parseInt(completedRows[0].count)  || 0,
    });

  } catch (error) {
    console.error('❌ Supervisor Dashboard Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch supervisor statistics', error: error.message });
  }
});

// =============================================================
//  MANAGER STATS  –  GET /api/dashboard/manager-stats
// =============================================================
router.get('/manager-stats', authenticate, async (req, res) => {
  try {
    const pool = db(req);

    const [
      [guardRows],
      [siteRows],
      [incidentRows],
      [patrolRows],
      [revenueRows],
      [approvalRows],
    ] = await Promise.all([

      pool.query(`
        SELECT COUNT(DISTINCT sa.user_id) AS activeGuards
        FROM shift_assignments sa
        JOIN shifts s ON sa.shift_id = s.shift_id
        WHERE s.shift_date = CURDATE()
          AND LOWER(s.status) IN ('ongoing', 'active', 'assigned')
      `),

      pool.query(`SELECT COUNT(*) AS totalSites FROM sites`),

      pool.query(`
        SELECT COUNT(*) AS incidentsToday
        FROM incidents
        WHERE DATE(created_at) = CURDATE()
      `),

      // Patrol completion rate over last 7 days
      pool.query(`
        SELECT
          ROUND(
            100.0 * SUM(CASE WHEN LOWER(status) = 'completed' THEN 1 ELSE 0 END)
            / GREATEST(COUNT(*), 1),
          0) AS completionRate
        FROM patrol_reports
        WHERE DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      `),

      // Revenue this month (graceful fallback if payments table missing)
      pool.query(`
        SELECT COALESCE(SUM(amount), 0) AS revenue
        FROM payments
        WHERE MONTH(payment_date) = MONTH(CURDATE())
          AND YEAR(payment_date)  = YEAR(CURDATE())
      `).catch(() => [[{ revenue: 0 }]]),

      pool.query(`
        SELECT COUNT(*) AS pendingApprovals
        FROM advances
        WHERE LOWER(status) = 'pending'
      `),
    ]);

    res.json({
      success:          true,
      activeGuards:     parseInt(guardRows[0].activeGuards)      || 0,
      totalSites:       parseInt(siteRows[0].totalSites)         || 0,
      incidentsToday:   parseInt(incidentRows[0].incidentsToday) || 0,
      completionRate:   parseInt(patrolRows[0].completionRate)   || 0,
      revenue:          parseFloat(revenueRows[0].revenue)       || 0,
      pendingApprovals: parseInt(approvalRows[0].pendingApprovals)|| 0,
    });

  } catch (error) {
    console.error('❌ Manager Stats Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch manager statistics' });
  }
});

// =============================================================
//  PERFORMANCE – top performers
//  GET /api/dashboard/performance/top-performers
// =============================================================
router.get('/performance/top-performers', authenticate, async (req, res) => {
  try {
    const pool = db(req);

    const [performers] = await pool.query(`
      SELECT
        CONCAT(u.first_name, ' ', u.surname)  AS name,
        u.role                                 AS role,
        COUNT(pr.id)                           AS totalPatrols,
        SUM(CASE WHEN LOWER(pr.status) = 'completed' THEN 1 ELSE 0 END) AS completed,
        ROUND(
          100.0 * SUM(CASE WHEN LOWER(pr.status) = 'completed' THEN 1 ELSE 0 END)
          / GREATEST(COUNT(pr.id), 1),
        0)                                     AS score,
        'N/A'                                  AS site
      FROM patrol_reports pr
      JOIN users u ON pr.user_id = u.staff_id
      WHERE DATE(pr.created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY u.staff_id, u.first_name, u.surname, u.role
      ORDER BY score DESC, totalPatrols DESC
      LIMIT 3
    `);

    res.json(performers);

  } catch (error) {
    console.error('❌ Top Performers Error:', error);
    res.status(500).json([]);
  }
});

// =============================================================
//  PATROLS – active today
//  GET /api/dashboard/patrols/active
// =============================================================
router.get('/patrols/active', authenticate, async (req, res) => {
  try {
    const pool = db(req);

    const [patrols] = await pool.query(`
      SELECT
        pr.id,
        CONCAT(u.first_name, ' ', u.surname)  AS officer,
        COALESCE(si.site_name, 'Unassigned')  AS site,
        pr.status,
        CASE
          WHEN LOWER(pr.status) = 'completed' THEN 100
          WHEN LOWER(pr.status) = 'active'    THEN 65
          ELSE 30
        END                                    AS progress,
        TIME_FORMAT(pr.created_at, '%H:%i')   AS startTime
      FROM patrol_reports pr
      JOIN users u ON pr.user_id = u.staff_id
      LEFT JOIN sites si ON pr.site_id = si.id
      WHERE LOWER(pr.status) = 'active'
        AND DATE(pr.created_at) = CURDATE()
      ORDER BY pr.created_at DESC
      LIMIT 5
    `);

    res.json(patrols);

  } catch (error) {
    console.error('❌ Active Patrols Error:', error);
    res.status(500).json([]);
  }
});

// =============================================================
//  INCIDENTS – recent today (manager panel)
//  GET /api/dashboard/incidents/recent
// =============================================================
router.get('/incidents/recent', authenticate, async (req, res) => {
  try {
    const pool = db(req);

    const [incidents] = await pool.query(`
      SELECT
        id,
        location                            AS site,
        incident_type                       AS type,
        severity,
        DATE_FORMAT(created_at, '%H:%i')    AS time,
        status
      FROM incidents
      WHERE DATE(created_at) = CURDATE()
      ORDER BY created_at DESC
      LIMIT 5
    `);

    res.json(incidents);

  } catch (error) {
    console.error('❌ Recent Incidents (manager) Error:', error);
    res.status(500).json([]);
  }
});

module.exports = router;