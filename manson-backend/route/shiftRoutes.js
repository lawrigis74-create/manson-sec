const express = require('express');
const router  = express.Router();
const { authenticate } = require('../middleware/auth');

// ── helper: attach guards + site_name to a shift row ────────────────────────
async function attachGuards(db, shift) {
  const [guards] = await db.query(
    `SELECT
       sa.staff_id,
       sa.assigned_at AS registered_at,
       COALESCE(CONCAT(u.first_name, ' ', u.surname), sa.staff_id) AS full_name
     FROM shift_assignments sa
     LEFT JOIN users u ON u.staff_id = sa.staff_id
     WHERE sa.shift_id = ?
     ORDER BY sa.assigned_at ASC`,
    [shift.shift_id]
  );
  shift.assigned_guards = guards || [];
  shift.assigned_count  = shift.assigned_guards.length;
  return shift;
}

// ── GET /  — all shifts with site name + guard count ────────────────────────
router.get('/', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');

    const [shifts] = await db.query(
      `SELECT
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
         s.created_by,
         s.created_at,
         CASE WHEN s.is_all_sites = 1 THEN NULL ELSE si.site_name END AS site_name,
         si.site_id AS site_code,
         COUNT(sa.id) AS assigned_count
       FROM shifts s
       LEFT JOIN sites si ON si.site_id = s.site_id
       LEFT JOIN shift_assignments sa ON sa.shift_id = s.shift_id
       GROUP BY s.shift_id
       ORDER BY s.shift_date DESC, s.start_time ASC`
    );

    res.json(shifts);
  } catch (error) {
    console.error('❌ Get Shifts Error:', error);
    res.status(500).json({ message: 'Failed to fetch shifts' });
  }
});

// ── POST /  — create a new shift ─────────────────────────────────────────────
router.post('/', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');
    const {
      site_id,
      shift_date,
      start_time,
      end_time,
      shift_type,
      supervisor_staff_id,
      supervisor_name,
      is_all_sites = 0,
      status = 'Scheduled'
    } = req.body;

    const created_by = req.user?.staff_id || req.user?.id;

    if (!shift_date || !shift_type) {
      return res.status(400).json({ message: 'shift_date and shift_type are required' });
    }

    const [result] = await db.query(
      `INSERT INTO shifts
         (site_id, shift_date, start_time, end_time, shift_type,
          supervisor_staff_id, supervisor_name, is_all_sites, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        is_all_sites ? null : (site_id || null),
        shift_date,
        start_time  || '06:30',
        end_time    || '18:30',
        shift_type,
        supervisor_staff_id || null,
        supervisor_name     || null,
        is_all_sites ? 1 : 0,
        status,
        created_by  || null
      ]
    );

    res.status(201).json({ success: true, shift_id: result.insertId });
  } catch (error) {
    console.error('❌ Create Shift Error:', error);
    res.status(500).json({ message: error.message || 'Failed to create shift' });
  }
});

// ── GET /meta/active-guards  — guards on today's shifts ───────────────────────────
// NOTE: This must come BEFORE /:shift_id to avoid "meta" being treated as a shift_id
router.get('/meta/active-guards', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');

    const [activeGuards] = await db.query(
      `SELECT
         sa.staff_id,
         COALESCE(CONCAT(u.first_name, ' ', u.surname), sa.staff_id) AS full_name,
         s.shift_type,
         s.site_id,
         si.site_name AS post,
         sa.assigned_at AS lastReport,
         'On Duty' AS status
       FROM shift_assignments sa
       JOIN shifts s  ON sa.shift_id = s.shift_id
       JOIN users  u  ON sa.staff_id = u.staff_id
       LEFT JOIN sites si ON si.site_id = s.site_id
       WHERE s.shift_date = CURDATE()
         AND s.status IN ('Scheduled', 'Ongoing', 'Active')
       ORDER BY sa.assigned_at DESC
       LIMIT 20`
    );

    res.json(activeGuards || []);
  } catch (error) {
    console.error('❌ Active Guards Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch active guards' });
  }
});

// ── POST /clock  — clock in / out ────────────────────────────────────────────
router.post('/clock', authenticate, async (req, res) => {
  try {
    const { clock_type } = req.body;
    const staff_id = req.user?.staff_id || req.user?.id;
    const db  = req.app.get('dbPool');
    const today = new Date().toISOString().split('T')[0];

    if (!staff_id || !clock_type) {
      return res.status(400).json({ success: false, message: 'staff_id and clock_type are required' });
    }

    const type = clock_type.toUpperCase();
    const [existing] = await db.query(
      `SELECT * FROM attendance WHERE staff_id = ? AND date = ?`,
      [staff_id, today]
    );

    if (existing.length > 0) {
      if (type === 'IN'  && !existing[0].check_in)  {
        await db.query(`UPDATE attendance SET check_in = CURRENT_TIME(), status = 'present' WHERE staff_id = ? AND date = ?`, [staff_id, today]);
      } else if (type === 'OUT' && !existing[0].check_out) {
        await db.query(`UPDATE attendance SET check_out = CURRENT_TIME() WHERE staff_id = ? AND date = ?`, [staff_id, today]);
      }
    } else {
      await db.query(
        `INSERT INTO attendance (staff_id, date, status, check_in, check_out)
         VALUES (?, ?, 'present', IF(?, CURRENT_TIME(), NULL), IF(?, CURRENT_TIME(), NULL))`,
        [staff_id, today, type === 'IN', type === 'OUT']
      );
    }

    res.json({ success: true, message: `Successfully clocked ${type}` });
  } catch (error) {
    console.error('❌ Clock Error:', error);
    res.status(500).json({ success: false, message: 'Failed to process clocking' });
  }
});

// ── GET /:shift_id  — single shift with full guard list ──────────────────────
router.get('/:shift_id', authenticate, async (req, res) => {
  try {
    const { shift_id } = req.params;
    const db = req.app.get('dbPool');

    const [rows] = await db.query(
      `SELECT
         s.*,
         CASE WHEN s.is_all_sites = 1 THEN NULL ELSE si.site_name END AS site_name,
         si.site_id AS site_code
       FROM shifts s
       LEFT JOIN sites si ON si.site_id = s.site_id
       WHERE s.shift_id = ?
       LIMIT 1`,
      [shift_id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Shift not found' });
    }

    const shift = await attachGuards(db, rows[0]);
    res.json(shift);
  } catch (error) {
    console.error('❌ Get Shift Error:', error);
    res.status(500).json({ message: 'Failed to fetch shift details' });
  }
});

// ── PATCH /:shift_id  — update shift (e.g. mark as Completed) ────────────────
router.patch('/:shift_id', authenticate, async (req, res) => {
  try {
    const { shift_id } = req.params;
    const { status, end_notes } = req.body;
    const db = req.app.get('dbPool');

    if (!status) {
      return res.status(400).json({ success: false, message: 'status is required' });
    }

    // Check shift exists
    const [rows] = await db.query(
      `SELECT shift_id FROM shifts WHERE shift_id = ? LIMIT 1`,
      [shift_id]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Shift not found' });
    }

    // Build dynamic update — only set end_notes column if your table has it
    // If you don't have an end_notes column yet, remove that part of the query
    const hasEndNotes = end_notes !== undefined && end_notes !== null;

    if (hasEndNotes) {
      // Try updating with end_notes; if the column doesn't exist this will throw
      // and we fall back below
      try {
        await db.query(
          `UPDATE shifts SET status = ?, end_notes = ? WHERE shift_id = ?`,
          [status, end_notes || null, shift_id]
        );
      } catch (colErr) {
        // Column probably doesn't exist — update status only
        await db.query(
          `UPDATE shifts SET status = ? WHERE shift_id = ?`,
          [status, shift_id]
        );
      }
    } else {
      await db.query(
        `UPDATE shifts SET status = ? WHERE shift_id = ?`,
        [status, shift_id]
      );
    }

    res.json({ success: true, message: `Shift marked as ${status}` });
  } catch (error) {
    console.error('❌ Update Shift Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to update shift' });
  }
});

// ── POST /:shift_id/register  — guard joins a shift ──────────────────────────
router.post('/:shift_id/register', authenticate, async (req, res) => {
  try {
    const { shift_id } = req.params;
    const { staff_id }  = req.body;
    const assigned_by   = req.user?.staff_id || req.user?.id;
    const db = req.app.get('dbPool');

    if (!staff_id) {
      return res.status(400).json({ message: 'staff_id is required' });
    }

    // Duplicate check
    const [existing] = await db.query(
      `SELECT id FROM shift_assignments WHERE shift_id = ? AND staff_id = ?`,
      [shift_id, staff_id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Already registered for this shift' });
    }

    await db.query(
      `INSERT INTO shift_assignments (shift_id, assigned_by, staff_id) VALUES (?, ?, ?)`,
      [shift_id, assigned_by || null, staff_id]
    );

    res.json({ success: true, message: 'Guard registered successfully' });
  } catch (error) {
    console.error('❌ Register Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to register guard' });
  }
});

// ── POST /:shift_id/drop  — remove a guard from a shift ──────────────────────
router.post('/:shift_id/drop', authenticate, async (req, res) => {
  try {
    const { shift_id } = req.params;
    const { staff_id } = req.body;
    const db = req.app.get('dbPool');

    if (!staff_id) {
      return res.status(400).json({ success: false, message: 'staff_id is required' });
    }

    const [result] = await db.query(
      `DELETE FROM shift_assignments WHERE shift_id = ? AND staff_id = ?`,
      [shift_id, staff_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    res.json({ success: true, message: 'Staff dropped successfully' });
  } catch (error) {
    console.error('❌ Drop Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to drop staff' });
  }
});

module.exports = router;
