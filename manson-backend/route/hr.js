// routes/hr.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { authenticate } = require('../middleware/auth');

// Helper function to generate safe temporary credentials
const generateTemporaryPassword = (length = 12) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

// Main System Transporter Setup
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true, // Use SSL/TLS
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false // Bypasses local SSL handshake blocks
  }
});

// ==================== EMAIL TEMPLATE UTILITIES ====================

// Send Onboarding Approval Email
const sendApprovalEmail = async (user, tempPassword) => {
  try {
    await transporter.sendMail({
      from: `"Manson Security HR" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: "✅ Your Account Has Been Approved - Manson Security",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #10b981;">Congratulations ${user.first_name}!</h2>
          <p>Your registration has been approved by the HR Team.</p>
          <h3>Your Login Credentials:</h3>
          <p><strong>Email:</strong> ${user.email}</p>
          <p><strong>Temporary Password:</strong> <strong style="color:#ef4444; font-size: 16px;">${tempPassword}</strong></p>
          <p style="color: #dc2626; font-weight: bold;">
            ⚠️ Please change your password immediately after your first login.
          </p>
          <p>You can login here: <a href="http://localhost:5173/login" style="color:#10b981;">Manson Security Portal</a></p>
          <hr>
          <p>Best regards,<br><strong>HR Team - Manson Security</strong></p>
        </div>
      `
    });
    console.log(`✅ Approval email sent to ${user.email}`);
    return true;
  } catch (err) {
    console.error(`❌ Failed to send email to ${user.email}:`, err.message);
    return false;
  }
};

// Send Leave Status Update Notification Email (Fixes ReferenceError)
const sendLeaveStatusEmail = async (email, staffId, leaveType, decision) => {
  const isApproved = decision.toLowerCase() === 'approved';
  try {
    await transporter.sendMail({
      from: `"Manson Security HR" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `Leave Request Update: [${decision.toUpperCase()}] - ${staffId}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; background-color: #f8fafc; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0;">
          <h2 style="color: ${isApproved ? '#166534' : '#b91c1c'}; margin-bottom: 4px;">LEAVE APPLICATION UPDATE</h2>
          <p style="font-size: 14px; color: #64748b; margin-top: 0;">Automated System Notification</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 16px; line-height: 1.6;">Hello,</p>
          <p style="font-size: 16px; line-height: 1.6;">Your leave application has been reviewed by management. Below are the details:</p>
          <div style="background-color: #ffffff; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; font-weight: bold; color: #64748b; width: 40%;">Staff Reference:</td>
                <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${staffId}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Leave Category:</td>
                <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${leaveType}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Decision State:</td>
                <td style="padding: 6px 0;">
                  <span style="background-color: ${isApproved ? '#d1fae5' : '#fee2e2'}; color: ${isApproved ? '#065f46' : '#991b1b'}; padding: 4px 10px; border-radius: 6px; font-weight: bold; font-size: 13px; text-transform: uppercase;">
                    ${decision}
                  </span>
                </td>
              </tr>
            </table>
          </div>
          <p style="margin-top: 30px; color: #555;">Best regards,<br><strong>The Manson Team</strong></p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">This is a system-generated alert. Please do not reply directly to this email.</p>
        </div>
      `
    });
    console.log(`✅ Leave status update email sent to ${email}`);
    return true;
  } catch (err) {
    console.error(`❌ Failed to send leave status email to ${email}:`, err.message);
    return false;
  }
};

// ==================== HR DASHBOARD ====================
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');

    const [statsResult] = await db.query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE is_active = 1 AND status = 'approved') as totalStaff,
        (SELECT COUNT(*) FROM users WHERE status = 'pending') as pendingApprovals,
        (SELECT COUNT(DISTINCT staff_id) FROM attendance WHERE date = CURDATE() AND check_in IS NOT NULL) as activeToday,
        (SELECT COUNT(*) FROM leaves WHERE status = 'approved' AND CURDATE() BETWEEN start_date AND end_date) as onLeave,
        (SELECT COALESCE(SUM(amount), 0) FROM staff_advances 
         WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())) as totalAdvances
    `);

    const [recentPending] = await db.query(`
      SELECT national_id, first_name, surname, email, created_at 
      FROM users 
      WHERE status = 'pending' 
      ORDER BY created_at DESC LIMIT 5
    `);

    return res.json({
      success: true,
      stats: statsResult[0] || {},
      pendingApprovals: recentPending.map(u => ({
        id: u.national_id,
        name: `${u.first_name} ${u.surname}`,
        national_id: u.national_id,
        applied_date: new Date(u.created_at).toLocaleDateString()
      }))
    });

  } catch (error) {
    console.error('HR Dashboard Error:', error);
    return res.status(500).json({ success: false, message: "Failed to load HR dashboard" });
  }
});

// ==================== PENDING USERS ====================
router.get('/pending-users', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');
    const [users] = await db.query(`
        SELECT u.national_id, u.first_name, u.surname, u.email, u.phone, u.gender, r.role_name AS role, u.created_at 
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.status = 'pending' 
        ORDER BY u.created_at DESC
    `);
    return res.json({ success: true, data: users });
  } catch (err) {
    console.error('Pending users error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch pending users' });
  }
});

// ==================== APPROVED USERS ====================
router.get('/approved-users', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');
    const [users] = await db.query(`
        SELECT u.national_id, u.first_name, u.surname, u.email, u.phone, u.gender, r.role_name AS role,
               u.staff_id, u.default_site_id AS site_id, u.home_county AS county, u.created_at, u.updated_at AS updatedAt 
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.status = 'approved' 
        ORDER BY u.updated_at DESC
    `);
    return res.json({ success: true, data: users });
  } catch (err) {
    console.error('Approved users error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch approved users' });
  }
});

// ==================== SUBMIT NEW LEAVE REQUEST ====================
router.post('/leaves', authenticate, async (req, res) => {
  const db = req.app.get('dbPool');
  const { leave_type, start_date, end_date, reason } = req.body;
  const staff_id = req.user?.staff_id || req.user?.id;

  if (!leave_type || !start_date || !end_date || !reason?.trim()) {
    return res.status(400).json({ success: false, message: "All application parameters are required." });
  }

  if (!staff_id) {
    return res.status(400).json({ success: false, message: "User tracking reference identity missing." });
  }

  try {
    const sqlQuery = `
      INSERT INTO leaves (staff_id, leave_type, start_date, end_date, reason, status, created_at) 
      VALUES (?, ?, ?, ?, ?, 'Pending', CURRENT_TIMESTAMP)
    `;
    const [result] = await db.query(sqlQuery, [staff_id, leave_type, start_date, end_date, reason.trim()]);
    return res.status(201).json({ success: true, message: "Leave application submitted successfully!", leaveId: result.insertId });
  } catch (err) {
    console.error("Database execution error while writing leave file:", err);
    return res.status(500).json({ success: false, message: "Internal server error updating leaves records table." });
  }
});

// ==================== FETCH PERSONAL LEAVES ====================
router.get('/leaves', authenticate, async (req, res) => {
  const db = req.app.get('dbPool');
  const staff_id = req.user?.staff_id || req.user?.id; 

  if (!staff_id) {
    return res.status(400).json({ success: false, message: "User identity tracking session could not be parsed." });
  }

  try {
    let sqlQuery = 'SELECT id, staff_id, leave_type, start_date, end_date, reason, status, created_at FROM leaves';
    const queryParams = [];

    const userRole = req.user?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'director' && userRole !== 'hr') {
      sqlQuery += ' WHERE staff_id = ?';
      queryParams.push(staff_id);
    }

    sqlQuery += ' ORDER BY created_at DESC';
    const [rows] = await db.query(sqlQuery, queryParams);
    return res.json(rows);
  } catch (err) {
    console.error("Database error fetching individual leave entries:", err);
    return res.status(500).json({ success: false, message: "Failed to read personal leave record indexes." });
  }
});

// ==================== FETCH ALL LEAVE APPLICATIONS (Admin/Director View) ====================
router.get('/admin/leaves', authenticate, async (req, res) => {
  const db = req.app.get('dbPool');
  const userRole = req.user?.role?.toLowerCase();

  if (userRole !== 'admin' && userRole !== 'director' && userRole !== 'hr') {
    return res.status(403).json({ success: false, message: "Access Denied: Insufficient clearance privileges." });
  }

  try {
    const sqlQuery = `SELECT id, staff_id, leave_type, start_date, end_date, reason, status, created_at FROM leaves ORDER BY created_at DESC`;
    const [rows] = await db.query(sqlQuery);
    return res.json(rows);
  } catch (err) {
    console.error("Error fetching global admin leave matrix:", err);
    return res.status(500).json({ success: false, message: "Database read failure on administrative schema query." });
  }
});

// ==================== UPDATE LEAVE STATUS & DISPATCH EMAIL ====================
router.patch('/admin/leaves/:id/status', authenticate, async (req, res) => {
  const db = req.app.get('dbPool');
  const leaveId = req.params.id;
  const { status } = req.body; 
  const userRole = req.user?.role?.toLowerCase();

  if (userRole !== 'admin' && userRole !== 'director' && userRole !== 'hr') {
    return res.status(403).json({ success: false, message: "Unauthorized operational parameter modification request." });
  }

  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid system status state mutation target field value." });
  }

  try {
    const [leaveDetails] = await db.query(`
      SELECT l.staff_id, l.leave_type, u.email 
      FROM leaves l
      JOIN users u ON l.staff_id = u.staff_id 
      WHERE l.id = ?
    `, [leaveId]);

    if (leaveDetails.length === 0) {
      return res.status(404).json({ success: false, message: "Target document tracking file reference index item not found." });
    }

    const { email, staff_id, leave_type } = leaveDetails[0];

    const sqlQuery = `UPDATE leaves SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
    const [result] = await db.query(sqlQuery, [status, leaveId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Failed to execute system row mutation." });
    }

    if (email) {
      sendLeaveStatusEmail(email, staff_id, leave_type, status);
    } else {
      console.warn(`⚠️ No email found mapped to Staff ID: ${staff_id}. Notification skipped.`);
    }

    return res.json({ success: true, message: `Leave status updated to ${status} successfully and notification email triggered.` });
  } catch (err) {
    console.error("Error updating leave application status row/email:", err);
    return res.status(500).json({ success: false, message: "Internal Server Error: Failed to complete operation." });
  }
});

// ==================== ONBOARD & ASSIGN USER ====================
router.post('/complete-user-assignment', authenticate, async (req, res) => {
  const { national_id, staff_id, zone, county, shift_type, contract_start, contract_stop } = req.body;
  const db = req.app.get('dbPool');

  try {
    const [userUpdate] = await db.query("UPDATE users SET staff_id = ?, status = 'approved' WHERE national_id = ?", [staff_id, national_id]);

    if (userUpdate.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    await db.query(
      `INSERT INTO assignments (Staff_id, zone, county, shift_type, contract_start, contract_end, assigned_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [staff_id, zone, county, shift_type, contract_start, contract_stop, req.user.id]
    );

    return res.json({ success: true, message: "Onboarding and assignment completed!" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Assignment failed" });
  }
});

// ==================== APPROVE / REJECT USER ONBOARDING ====================
router.post('/approve-user', authenticate, async (req, res) => {
  const { national_id, action } = req.body;

  if (!national_id || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Invalid request' });
  }

  try {
    const db = req.app.get('dbPool');

    if (action === 'approve') {
      const tempPassword = generateTemporaryPassword(12);
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(tempPassword, salt);

      const [result] = await db.query(`
        UPDATE users SET status = 'approved', password = ?, is_active = 1, must_change_password = 1, updatedAt = CURRENT_TIMESTAMP 
        WHERE national_id = ? AND status = 'pending'
      `, [hashedPassword, national_id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: 'User not found or already processed' });
      }

      const [userRows] = await db.query('SELECT first_name, surname, email FROM users WHERE national_id = ?', [national_id]);
      const user = userRows[0];
      const emailSent = user?.email ? await sendApprovalEmail(user, tempPassword) : false;

      return res.json({ success: true, message: emailSent ? 'User approved and email sent successfully' : 'User approved successfully', temporaryPassword: tempPassword });
    } else {
      const [result] = await db.query(`UPDATE users SET status = 'rejected', is_active = 0, updatedAt = CURRENT_TIMESTAMP WHERE national_id = ? AND status = 'pending'`, [national_id]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: 'User not found or already processed' });
      }
      return res.json({ success: true, message: 'User rejected successfully' });
    }
  } catch (err) {
    console.error('Approval error:', err);
    return res.status(500).json({ success: false, message: 'Server error during approval process' });
  }
});

// ==================== RESEND ACCOUNT CREDENTIALS EMAIL ====================
router.post('/resend-email', authenticate, async (req, res) => {
  const { national_id } = req.body;
  const db = req.app.get('dbPool');

  try {
    const [userRows] = await db.query('SELECT first_name, surname, email FROM users WHERE national_id = ?', [national_id]);
    if (userRows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });

    const user = userRows[0];
    const tempPassword = generateTemporaryPassword(12);
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    await db.query('UPDATE users SET password = ? WHERE national_id = ?', [hashedPassword, national_id]);
    const emailSent = await sendApprovalEmail(user, tempPassword);

    return res.json({ success: emailSent, message: emailSent ? 'New login credentials sent!' : 'Gmail Auth failed. Check App Password.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ==================== POST: SUBMIT NEW GUARD APPLICATION ====================
// Fixed old callback syntax to clean Async/Await implementation
router.post('/apply', async (req, res) => {
  const db = req.app.get('dbPool');
  const { firstName, lastName, idNumber, email, phoneNumber, assignedShift, guardQuantity, totalAmount, locationArea, locationType, otherDescription, commencementDate } = req.body;
  const fullName = `${firstName} ${lastName}`.trim();

  if (!idNumber || idNumber.length !== 8 || !phoneNumber || phoneNumber.length !== 12) {
    return res.status(400).json({ error: "Invalid ID (8 digits) or Phone (12 digits) format." });
  }

  try {
    const sqlQuery = `INSERT INTO guard_applications 
    (full_name, email, id_number, phone_number, assigned_shift, guard_quantity, total_amount, location_area, location_type, other_description, commencement_date, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`;

    const values = [fullName, email, idNumber, phoneNumber, assignedShift, guardQuantity, totalAmount, locationArea, locationType, otherDescription, commencementDate];
    const [result] = await db.query(sqlQuery, values);
    const applicationID = result.insertId;

    const departments = ['HR', 'ADMIN', 'DIRECTOR'];
    console.log(`--- [SYSTEM ALERT] ${new Date().toISOString()} ---`);
    departments.forEach(dept => {
      console.log(`Notification sent to ${dept}: New request from ${fullName} for ${guardQuantity} guards.`);
    });

    return res.status(200).json({ success: true, message: "Application successfully shared with HR, Admin, and Director.", id: applicationID });
  } catch (err) {
    console.error("Database Error:", err);
    return res.status(500).json({ error: "Database error during submission." });
  }
});

// ==================== GET: RETRIEVE ALL GUARD APPLICATIONS ====================
router.get('/applications', async (req, res) => {
  const db = req.app.get('dbPool');
  try {
    const [results] = await db.query("SELECT * FROM guard_applications ORDER BY created_at DESC");
    return res.status(200).json(results);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==================== PATCH: UPDATE GUARD APPLICATION STATUS ====================
router.patch('/status/:id', async (req, res) => {
  const db = req.app.get('dbPool');
  const { id } = req.params;
  const { newStatus, reviewerRole } = req.body; 

  try {
    const [result] = await db.query("UPDATE guard_applications SET status = ? WHERE id = ?", [newStatus, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Application not found." });
    }
    console.log(`[FEEDBACK] Application ${id} updated to ${newStatus} by ${reviewerRole}`);
    return res.json({ message: `Status updated successfully to ${newStatus}.` });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
// ==================== GET: RETRIEVE ALL GUARD APPLICATIONS ====================
// Changed path from '/applications' to '/GuardApplicationsView'
router.get('/GuardApplicationsView', async (req, res) => {
  const db = req.app.get('dbPool');
  try {
    const [results] = await db.query("SELECT * FROM guard_applications ORDER BY created_at DESC");
    return res.status(200).json(results);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
// ==================== GET CURRENT ASSIGNMENT (for Re-assign Modal) ====================
router.get('/user-assignment/:national_id', authenticate, async (req, res) => {
  const { national_id } = req.params;
  const db = req.app.get('dbPool');

  try {
    const [assignment] = await db.query(`
      SELECT a.* 
      FROM assignments a
      JOIN users u ON a.staff_id = u.staff_id
      WHERE u.national_id = ?
    `, [national_id]);

    return res.json({
      success: true,
      assignment: assignment[0] || null
    });
  } catch (err) {
    console.error('Fetch assignment error:', err);
    return res.status(500).json({ success: false, message: "Failed to fetch assignment" });
  }
});

// ==================== UPDATE EXISTING ASSIGNMENT (Re-assign) ====================
router.post('/update-assignment', authenticate, async (req, res) => {
  const { national_id, staff_id, zone, county, shift_type, contract_start, contract_stop } = req.body;
  const db = req.app.get('dbPool');

  if (!national_id) {
    return res.status(400).json({ success: false, message: "National ID is required" });
  }

  try {
    // Update staff_id in users table if provided
    if (staff_id) {
      await db.query(
        "UPDATE users SET staff_id = ?, updatedAt = CURRENT_TIMESTAMP WHERE national_id = ?",
        [staff_id, national_id]
      );
    }

    // Check if assignment record exists
    const [existing] = await db.query(`
      SELECT id FROM assignments 
      WHERE staff_id = (SELECT staff_id FROM users WHERE national_id = ? LIMIT 1)
    `, [national_id]);

    if (existing.length > 0) {
      // Update existing assignment
      await db.query(`
        UPDATE assignments 
        SET zone = ?, county = ?, shift_type = ?, 
            contract_start = ?, contract_end = ?, 
            updated_at = CURRENT_TIMESTAMP
        WHERE staff_id = (SELECT staff_id FROM users WHERE national_id = ? LIMIT 1)
      `, [zone, county, shift_type, contract_start, contract_stop, national_id]);
    } else {
      // Create new assignment
      await db.query(`
        INSERT INTO assignments (staff_id, zone, county, shift_type, contract_start, contract_end, assigned_by) 
        VALUES ((SELECT staff_id FROM users WHERE national_id = ? LIMIT 1), ?, ?, ?, ?, ?, ?)
      `, [national_id, zone, county, shift_type, contract_start, contract_stop, req.user.id]);
    }

    return res.json({ success: true, message: "Assignment updated successfully!" });
  } catch (err) {
    console.error('Update assignment error:', err);
    return res.status(500).json({ success: false, message: "Failed to update assignment" });
  }
});

module.exports = router;

