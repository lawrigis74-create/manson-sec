// route/assignments.js
const express = require('express');
const router = express.Router();
const db = require('../config/db'); // MySQL2 promise pool

// ====================== GET ALL ASSIGNMENTS ======================
router.get('/', async (req, res) => {
  try {
    const sql = `
      SELECT 
        a.*,
        CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) as staff_name,
        u.role_id as staff_role
      FROM assignments a
      LEFT JOIN users u ON a.staff_id = u.staff_id
      ORDER BY a.id DESC
    `;

    const [results] = await db.query(sql);
    res.json(results);
  } catch (err) {
    console.error("Database SELECT Error:", err);

    // Fallback query without JOIN
    try {
      const [fallbackResults] = await db.query('SELECT * FROM assignments ORDER BY id DESC');
      return res.json(fallbackResults);
    } catch (fallbackErr) {
      console.error("Fallback query failed:", fallbackErr);
    }

    res.status(500).json({ 
      message: "Failed to fetch assignments", 
      error: err.message 
    });
  }
});

// ====================== POST NEW ASSIGNMENT ======================
router.post('/', async (req, res) => {
  try {
    const { 
      staff_id, 
      siteID,       // Incoming form data string representing operational site or zone
      county,
      shift, 
      startDate, 
      endDate, 
      assignedBy, 
      notes 
    } = req.body;

    if (!staff_id || !siteID || !shift) {
      return res.status(400).json({ 
        message: "Staff ID, Site/Zone reference, and Shift are required fields." 
      });
    }

    const sqlQuery = `
      INSERT INTO assignments (
        staff_id, 
        zone, 
        county, 
        shift_type, 
        contract_start, 
        contract_end, 
        status, 
        assigned_by,
        notes,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, NOW())
    `;

    const values = [
      staff_id,
      siteID || null,               // Mapped carefully into zone field
      county || 'Nairobi',          // Default context if missing
      shift,
      startDate || null,
      endDate || null,
      assignedBy || 'HR Management',
      notes || null
    ];

    const [result] = await db.query(sqlQuery, values);

    res.status(201).json({ 
      success: true, 
      message: "Staff assignment registered successfully!", 
      assignmentId: result.insertId 
    });

  } catch (err) {
    console.error("INSERT Error:", err);

    if (err.code === 'ER_DUP_ENTRY' || err.message.includes('Duplicate entry')) {
      return res.status(409).json({ message: "This staff member is already assigned to an active duty post." });
    }

    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(500).json({ 
        message: "Database structure variant detected. Please verify your table structure matches." 
      });
    }

    res.status(500).json({ 
      message: "Failed to create operational deployment record", 
      error: err.message 
    });
  }
});

// ====================== PUT (UPDATE ASSIGNMENT) ======================
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { shift, startDate, endDate, notes, status, zone, county } = req.body;

  if (!id) {
    return res.status(400).json({ message: "Assignment ID reference parameter is missing" });
  }

  try {
    const sql = `
      UPDATE assignments 
      SET 
        shift_type = COALESCE(?, shift_type),
        contract_start = COALESCE(?, contract_start),
        contract_end = COALESCE(?, contract_end),
        notes = COALESCE(?, notes),
        status = COALESCE(?, status),
        zone = COALESCE(?, zone),
        county = COALESCE(?, county),
        updated_at = NOW()
      WHERE id = ?
    `;

    const values = [
      shift || null,
      startDate || null,
      endDate || null,
      notes || null,
      status || null,
      zone || null,
      county || null,
      id
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Assignment record reference not found" });
    }

    res.json({ 
      success: true, 
      message: "Assignment changes applied seamlessly" 
    });

  } catch (err) {
    console.error("UPDATE Error:", err);
    res.status(500).json({ message: "Failed to update assignment settings" });
  }
});

// ====================== DELETE (UNASSIGN) ======================
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "Assignment ID variable missing" });
  }

  try {
    const [result] = await db.query('DELETE FROM assignments WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "No assignment found matching that ID" });
    }

    res.json({ 
      success: true, 
      message: "Staff record unassigned successfully" 
    });

  } catch (err) {
    console.error("DELETE Error:", err);
    res.status(500).json({ message: "Failed to erase operational deployment entry" });
  }
});

module.exports = router;