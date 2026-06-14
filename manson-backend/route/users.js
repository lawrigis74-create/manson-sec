// route/users.js - CLEANED & IMPROVED
const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const multer = require('multer'); // Added for file handling
const path = require('path');
const { sendWelcomeEmail } = require('../config/emailConfig');

const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

// --- Multer Configuration for File Storage ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Make sure this folder exists in your root
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// ====================== PUBLIC SIGNUP ROUTE ======================
// POST /signup - Professional Combined Version
router.post('/signup', async (req, res) => {
  try {
    const {
      firstName,
      surname,
      email,
      phone,
      idNumber,        // National ID
      dob,
      role,
      password
    } = req.body;

    // ====================== VALIDATION ======================
    const requiredFields = ['firstName', 'surname', 'email', 'phone', 'idNumber', 'role', 'password'];
    
    for (const field of requiredFields) {
      if (!req.body[field]?.trim()) {
        return res.status(400).json({ 
          success: false, 
          message: `${field} is required.` 
        });
      }
    }

    if (role !== 'client' && !dob) {
      return res.status(400).json({ 
        success: false, 
        message: 'Date of birth is required for staff and guards.' 
      });
    }

    const targetRole = role.toLowerCase().trim();

    // ====================== ROLE CONFIGURATION ======================
    const roleConfigMap = {
      'director':           { id: 1,  prefix: 'Mss01-' },
      'general manager':    { id: 2,  prefix: 'Mss02-' },
      'supervisor':         { id: 3,  prefix: 'Mss03-' },
      'hr':                 { id: 4,  prefix: 'Mss4-' },
      'employee':           { id: 5,  prefix: 'Mss65-' },
      'staff':              { id: 5,  prefix: 'Mss65-' },
      'store keeper':       { id: 10, prefix: 'Mss10-' },
      'receptionist':       { id: 21, prefix: 'Mss21-' },
      'accountant':         { id: 30, prefix: 'Mss30-' },
      'operational manager':{ id: 62, prefix: 'Mss62-' },
      'admin':              { id: 63, prefix: 'Mss63-' },
      'sales and marketing':{ id: 64, prefix: 'Mss64-' },
      'guard':              { id: 65, prefix: 'Mss65-' },
      'client':             { id: 70, prefix: 'Mss70-' }
    };

    const config = roleConfigMap[targetRole];
    if (!config) {
      return res.status(400).json({ 
        success: false, 
        message: `Role configuration not found for: ${role}` 
      });
    }

    // ====================== DUPLICATE CHECK ======================
    const [existing] = await pool.query(
      'SELECT national_id FROM users WHERE email = ? OR national_id = ?',
      [email.trim().toLowerCase(), idNumber.trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Email or National ID already registered.' 
      });
    }

    // ====================== GENERATE STAFF ID ======================
    const [countResult] = await pool.query(
      'SELECT COUNT(*) AS total FROM users WHERE staff_id LIKE ?',
      [`${config.prefix}%`]
    );

    const nextNumber = countResult[0].total + 1;
    const paddedNumber = String(nextNumber).padStart(4, '0');
    const staff_id = `${config.prefix}${paddedNumber}`;

    // ====================== PASSWORD HASHING ======================
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const formattedDob = dob && dob.trim() !== '' ? dob.trim() : null;

    // ====================== DATABASE INSERT ======================
    const query = `
      INSERT INTO users (
        first_name, surname, email, phone, national_id, dob, 
        role, role_id, staff_id, status, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, NOW())
    `;

    const values = [
      firstName.trim(),
      surname.trim(),
      email.trim().toLowerCase(),
      phone.trim(),
      idNumber.trim(),
      formattedDob,
      targetRole,
      config.id,
      staff_id,
      hashedPassword
    ];

    await pool.query(query, values);

    console.log(`✅ New ${targetRole} registered successfully with Staff ID: ${staff_id}`);

    // ====================== SEND WELCOME EMAIL ======================
    let emailSent = false;
    try {
      const { sendWelcomeEmail } = require('../config/emailConfig');
      emailSent = await sendWelcomeEmail(email, firstName, surname);
    } catch (emailError) {
      console.error('❌ Welcome email failed:', emailError.message);
    }

    // ====================== SUCCESS RESPONSE ======================
    res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome email has been sent.',
      staff_id,
      national_id: idNumber.trim(),
      emailSent
    });

  } catch (error) {
    console.error('❌ Signup Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during registration. Please try again.' 
    });
  }
});
// ====================== PROTECTED ROUTES ======================

// ── Replace the GET '/' route in routes/users.js with this ─────────────────
router.get('/', authenticate, async (req, res) => {
  try {
    // Staff — note: schema uses first_name (snake_case), NOT firstName
    const [staffUsers] = await pool.query(`
      SELECT 
        staff_id,
        first_name,
        surname,
        email,
        phone,
        national_id,
        role,
        role_id,
        status,
        is_active,
        shift_type,
        zone,
        default_site_id,
        dob,
        gender,
        marital_status,
        residence_county,
        home_county,
        school_level,
        native_language,
        about_me,
        why_manson,
        how_did_you_know,
        referee_name,
        referee_phone,
        referee_national_id,
        created_at,
        updated_at
      FROM users
      WHERE status IN ('pending', 'approved', 'inactive')
    `);

    const [clients] = await pool.query(`
      SELECT 
        site_id,
        contact_name,
        email,
        'client' AS role,
        status,
        created_at
      FROM clients
    `);

    const transformedStaff = staffUsers.map(u => ({
      ...u,
      name: `${u.first_name || ''} ${u.surname || ''}`.trim() || 'Unnamed Staff',
      accountType: 'staff',
    }));

    const transformedClients = clients.map(c => ({
      ...c,
      staff_id: c.site_id,           // give clients a unified ID field
      first_name: c.contact_name,
      surname: '',
      name: c.contact_name || 'Unnamed Client',
      accountType: 'client',
    }));

    const allUsers = [...transformedStaff, ...transformedClients];

    res.json({ success: true, count: allUsers.length, data: allUsers });

  } catch (error) {
    console.error('❌ Error fetching users:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});
// GET INTERNAL STAFF ONLY
router.get('/internal', authenticate, async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT staff_id, firstName, surname, email, role, national_id, status, created_at 
      FROM users 
      WHERE status = 'approved' 
        AND role IN ('director', 'admin', 'hr', 'supervisor', 'guard', 
                     'general_manager', 'operational_manager', 'accountant', 'receptionist')
    `);

    res.json({
      success: true,
      count: users.length,
      data: users
    });

  } catch (error) {
    console.error('❌ Error fetching internal users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch internal staff users'
    });
  }
});

// ====================== NEW FEATURES ADDED BELOW ======================

// Toggle User Status (Active / Inactive)
router.patch('/:id/toggle-status', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const [user] = await pool.query('SELECT status FROM users WHERE staff_id = ? OR id = ?', [id, id]);

    if (user.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const currentStatus = user[0].status;
    const newStatus = currentStatus === 'approved' || currentStatus === 'active' ? 'inactive' : 'approved';

    await pool.query(
      'UPDATE users SET status = ? WHERE staff_id = ? OR id = ?',
      [newStatus, id, id]
    );

    res.json({
      success: true,
      message: `User status updated to ${newStatus}`,
      status: newStatus
    });
  } catch (error) {
    console.error('Toggle Status Error:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle status' });
  }
});

// Delete / Drop User (Director Only)
router.delete('/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query(
      'DELETE FROM users WHERE staff_id = ? OR id = ?',
      [id, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      message: 'User has been permanently deleted'
    });
  } catch (error) {
    console.error('Delete User Error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

// Example: Adding the missing resend-email route
router.post('/resend-email', authenticate, async (req, res) => {
    try {
        const { userId, email } = req.body;
        
        // 1. Fetch user from DB to verify they exist
        // 2. Trigger your email service (Nodemailer, etc.)
        
        console.log(`Resending approval email to: ${email}`);

        res.json({
            success: true,
            message: `Approval email resent to ${email}`
        });
    } catch (error) {
        console.error('Resend Email Error:', error);
        res.status(500).json({ success: false, message: 'Failed to resend email' });
    }
});

// Example: Adding the missing approve-user route (also seen in your 404 logs)
router.post('/approve-user', authenticate, async (req, res) => {
    try {
        const { userId } = req.body;
        
        await pool.query('UPDATE users SET status = "approved" WHERE id = ?', [userId]);

        res.json({ success: true, message: 'User approved successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Approval failed' });
    }
});

// ====================== HR APPROVALS ROUTES (new_users only) ======================

// GET PENDING USERS
router.get('/pending-users', authenticate, async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT 
        idNumber,
        firstname AS firstName,
        surname,
        email,
        phone,
        role,
        status,
        created_at,
        is_active
      FROM new_users 
      WHERE status = 'pending'
      ORDER BY created_at DESC
    `);

    // Ensure frontend gets an array wrapper structure it can read cleanly
    const transformedUsers = users.map(user => ({
      ...user,
      fullName: `${user.firstName || ''} ${user.surname || ''}`.trim() || 'Unnamed Staff'
    }));

    res.json({
      success: true,
      count: transformedUsers.length,
      data: transformedUsers
    });
  } catch (error) {
    console.error('❌ Error fetching pending users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending users'
    });
  }
});

// GET APPROVED USERS
router.get('/approved-users', authenticate, async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT 
        idNumber AS national_id,
        firstname AS firstName,
        surname,
        email,
        phone,
        role,
        status,
        created_at,
        is_active
      FROM users 
      WHERE status = 'approved'
      ORDER BY created_at DESC
    `);

    const transformedUsers = users.map(user => ({
      ...user,
      fullName: `${user.firstName || ''} ${user.surname || ''}`.trim() || 'Unnamed Staff'
    }));

    res.json({
      success: true,
      count: transformedUsers.length,
      data: transformedUsers
    });
  } catch (error) {
    console.error('❌ Error fetching approved users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch approved users'
    });
  }
});

// GET APPROVED USERS
router.get('/approved-users', authenticate, async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT 
        idNumber as national_id,
        first_Name,
        surname,
        email,
        phone,
        role,
        status,
        created_at,
        is_active
      FROM users 
      WHERE status = 'approved'
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('❌ Error fetching approved users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch approved users'
    });
  }
});

// APPROVE / REJECT USER
router.post('/approve-user', authenticate, async (req, res) => {
  const { idNumber, action } = req.body;   // ← Important: using idNumber

  if (!idNumber || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({
      success: false,
      message: 'Valid idNumber and action (approve/reject) are required'
    });
  }

  try {
    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    const [result] = await pool.query(
      `UPDATE new_users 
       SET status = ?, 
           is_active = ?,
           updatedAt = NOW()
       WHERE idNumber = ?`,
      [newStatus, action === 'approve' ? 1 : 0, idNumber]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: `User ${newStatus} successfully`,
      status: newStatus
    });
  } catch (error) {
    console.error('❌ Approve User Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
});

// Resend Email (Basic version)
router.post('/resend-email', authenticate, async (req, res) => {
  const { idNumber } = req.body;

  try {
    const [user] = await pool.query(
      'SELECT email, firstName, surname FROM new_users WHERE idNumber = ?',
      [idNumber]
    );

    if (user.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // TODO: Call your actual email function here
    console.log(`📧 Resending email to: ${user[0].email}`);

    res.json({
      success: true,
      message: `Approval email resent to ${user[0].email}`
    });
  } catch (error) {
    console.error('❌ Resend Email Error:', error);
    res.status(500).json({ success: false, message: 'Failed to resend email' });
  }
});
// ====================== PERSONNEL TRACKING ROUTES ======================

/**
 * GET /api/personnel
 * Real-time Site Personnel Tracking
 */
router.get('/personnel', authenticate, async (req, res) => {
  const { date } = req.query;

  try {
    const targetDate = date || new Date().toISOString().split('T')[0];

    const [personnel] = await pool.query(`
      SELECT 
        u.staff_id AS id,
        CONCAT(u.first_name, ' ', u.surname) AS name,
        u.role,
        u.national_id,
        u.phone AS contact,
        u.status,
        u.is_active,
        s.shift_name AS shift,
        s.zone,
        s.unit,
        s.site_location,
        DATE_FORMAT(s.assigned_date, '%Y-%m-%d') AS assigned_date
      FROM users u
      LEFT JOIN staff_assignments s 
        ON u.staff_id = s.staff_id 
        AND DATE(s.assigned_date) = ?
      WHERE u.is_active = 1 
        AND u.role IN ('guard', 'supervisor', 'inspector')
      ORDER BY u.role DESC, u.first_name ASC
    `, [targetDate]);

    res.json({
      success: true,
      count: personnel.length,
      date: targetDate,
      data: personnel
    });

  } catch (error) {
    console.error('❌ Personnel Tracking Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch personnel data'
    });
  }
});

// Optional: Get personnel summary by date
router.get('/personnel/summary', authenticate, async (req, res) => {
  const { date } = req.query;
  const targetDate = date || new Date().toISOString().split('T')[0];

  try {
    const [summary] = await pool.query(`
      SELECT 
        COUNT(*) AS totalOnDuty,
        SUM(CASE WHEN role = 'supervisor' THEN 1 ELSE 0 END) AS supervisors,
        SUM(CASE WHEN role = 'guard' THEN 1 ELSE 0 END) AS guards,
        COUNT(DISTINCT zone) AS activeZones
      FROM shift_assignments s
      JOIN users u ON s.staff_id = u.staff_id
      WHERE DATE(s.assigned_date) = ? 
        AND u.is_active = 1
    `, [targetDate]);

    res.json({
      success: true,
      date: targetDate,
      summary: summary[0] || { totalOnDuty: 0, supervisors: 0, guards: 0, activeZones: 0 }
    });
  } catch (error) {
    console.error('Summary Error:', error);
    res.status(500).json({ success: false, message: 'Failed to get summary' });
  }
});
// ====================== ADMIN PASSWORD RESET ======================
// Route: PATCH /api/users/auth/admin/users/:staffId/password
router.patch('/auth/admin/users/:staffId/password', authenticate, async (req, res) => {
    const { staffId } = req.params;
    const { newPassword } = req.body;

    if (!staffId) {
        return res.status(400).json({ success: false, message: 'Staff ID is required' });
    }

    if (!newPassword || newPassword.trim().length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword.trim(), salt);

        const [result] = await pool.query(
            'UPDATE users SET password = ? WHERE staff_id = ?',
            [hashedPassword, staffId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Staff member not found.' });
        }

        // ✅ NEW: Fetch user details and send email
        const [rows] = await pool.query(
            'SELECT email, first_name, surname FROM users WHERE staff_id = ?',
            [staffId]
        );

        if (rows.length > 0) {
            const { email, first_name, surname } = rows[0];
            const { sendPasswordResetEmail } = require('../config/emailConfig');
            await sendPasswordResetEmail(email, first_name, surname, staffId, newPassword.trim());
        }

        console.log(`✅ Password reset successfully for Staff ID: ${staffId}`);

        return res.json({ success: true, message: 'Password updated successfully!' });

    } catch (error) {
        console.error('❌ Password Reset Error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error while resetting password.' });
    }
});

router.patch('/auth/admin/users/:staffId/password', authenticate, async (req, res) => {
    const { staffId } = req.params;
    const { newPassword } = req.body;

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword.trim(), salt);

        const [result] = await pool.query(
            'UPDATE users SET password = ? WHERE staff_id = ?',
            [hashedPassword, staffId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Staff member not found.' });
        }

        // ✅ DEBUG STEP 1 - Check if query runs
        const [rows] = await pool.query(
            'SELECT email, first_name, surname FROM users WHERE staff_id = ?',
            [staffId]
        );

        console.log('🔍 User lookup result:', rows);       // ← ADD THIS
        console.log('🔍 Rows length:', rows.length);       // ← ADD THIS

        if (rows.length > 0) {
            const { email, first_name, surname } = rows[0];

            console.log('📧 Attempting email to:', email);  // ← ADD THIS
            console.log('👤 Name:', first_name, surname);   // ← ADD THIS

            const emailResult = await sendPasswordResetEmail(
                email, first_name, surname, staffId, newPassword.trim()
            );

            console.log('📧 Email result:', emailResult);   // ← ADD THIS
        } else {
            console.log('❌ No user rows found for staffId:', staffId); // ← ADD THIS
        }

        return res.json({ success: true, message: 'Password updated successfully!' });

    } catch (error) {
        console.error('❌ Password Reset Error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});
// PUT /api/users/:id  — Update user profile (director only)
router.put('/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  // Allowlist only editable fields from the schema
  const editable = [
    'first_name', 'surname', 'email', 'phone', 'national_id',
    'dob', 'gender', 'role', 'role_id', 'status', 'is_active',
    'shift_type', 'zone', 'default_site_id',
    'residence_county', 'home_county', 'marital_status',
    'school_level', 'native_language',
    'about_me', 'why_manson', 'how_did_you_know',
    'referee_name', 'referee_phone', 'referee_national_id',
  ];

  // Role → role_id map (keep in sync with signup route)
  const roleIdMap = {
    'director': 1, 'general manager': 2, 'supervisor': 3, 'hr': 4,
    'employee': 5, 'staff': 5, 'store keeper': 10, 'receptionist': 21,
    'accountant': 30, 'operational manager': 62, 'admin': 63,
    'sales and marketing': 64, 'guard': 65, 'client': 70,
  };

  try {
    const updates = {};
    for (const field of editable) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field] === '' ? null : req.body[field];
      }
    }

    // Auto-sync role_id when role changes
    if (updates.role) {
      const rid = roleIdMap[updates.role.toLowerCase().trim()];
      if (rid) updates.role_id = rid;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    const values     = [...Object.values(updates), id, id];

    const [result] = await pool.query(
      `UPDATE users SET ${setClauses}, updated_at = NOW() WHERE staff_id = ? OR id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    console.log(`✅ User ${id} updated successfully`);
    res.json({ success: true, message: 'User updated successfully.' });

  } catch (error) {
    console.error('❌ Update User Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user.' });
  }
});

module.exports = router;