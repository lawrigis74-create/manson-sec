// routes/guard.js
const express = require('express');
const router = express.Router();

// ====================== MIDDLEWARE ======================
const { authenticate } = require('../middleware/auth');

// Models (MongoDB - for guard features)
const GuardAttendance = require('../models/GuardAttendance');
const Shift = require('../models/ShiftModel');

// ====================== NEW ROUTE ADDED TO FIX 404 ======================

/**
 * GET All Active Guards (Used by SupervisorPatrol.jsx)
 * FETCH PATH: GET http://localhost:5001/api/guards
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');
    if (!db) {
      return res.status(500).json({ success: false, error: "Database connection error" });
    }

    // Querying MySQL staff table for active security guards
    const sqlQuery = `
      SELECT id, name, site_id, role, status 
      FROM staff 
      WHERE (role LIKE '%guard%' OR role LIKE '%security%' OR role LIKE '%staff%') 
        AND status = 'active'
      ORDER BY name ASC
    `;

    const [guards] = await db.query(sqlQuery);

    // Return direct array to cleanly map across frontend state elements
    res.json(guards);
  } catch (err) {
    console.error('❌ Error fetching active guards list:', err);
    res.status(500).json({
      success: false,
      error: "Failed to retrieve guards tracking index map"
    });
  }
});

// ====================== GUARD DASHBOARD & ATTENDANCE ======================

/**
 * GET Guard Stats for Dashboard
 */
router.get('/dashboard/guard-stats', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await GuardAttendance.findOne({
      guard: userId,
      date: { $gte: today }
    }).sort({ createdAt: -1 });

    const shift = await Shift.findOne({ 
      guard: userId,
      status: 'active'
    }) || {};

    res.json({
      success: true,
      data: {
        attendance: attendance || { status: 'off_duty' },
        shift: {
          shiftType: shift.shiftType || null,
          time: shift.time || null,
          site: shift.site || "Westgate Mall",
          gate: shift.gate || "Gate A",
          location: shift.location
        }
      }
    });
  } catch (err) {
    console.error('Guard Stats Error:', err);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch guard statistics" 
    });
  }
});

/**
 * POST Clock In / Clock Out
 */
router.post('/clock', authenticate, async (req, res) => {
  try {
    const { action } = req.body;
    const userId = req.user.id;

    if (!['clock_in', 'clock_out'].includes(action)) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid action. Must be 'clock_in' or 'clock_out'" 
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let attendance = await GuardAttendance.findOne({
      guard: userId,
      date: { $gte: today }
    });

    if (action === 'clock_in') {
      if (attendance && attendance.status === 'clocked_in') {
        return res.status(400).json({ 
          success: false, 
          message: "Already clocked in for today" 
        });
      }

      if (!attendance) {
        attendance = new GuardAttendance({
          guard: userId,
          date: today,
          status: 'clocked_in',
          clockInTime: new Date(),
        });
      } else {
        attendance.status = 'clocked_in';
        attendance.clockInTime = new Date();
      }
    } else {
      if (!attendance || attendance.status !== 'clocked_in') {
        return res.status(400).json({ 
          success: false, 
          message: "You must clock in first" 
        });
      }

      attendance.status = 'clocked_out';
      attendance.clockOutTime = new Date();

      if (attendance.clockInTime) {
        attendance.duration = (new Date() - attendance.clockInTime) / (1000 * 60);
      }
    }

    await attendance.save();

    res.json({
      success: true,
      message: action === 'clock_in' ? "Clocked in successfully" : "Clocked out successfully",
      data: attendance
    });

  } catch (err) {
    console.error('Clock Error:', err);
    res.status(500).json({ 
      success: false, 
      message: "Server error during clock operation" 
    });
  }
});

// ====================== GUARD DEPLOYMENT APPLICATION ======================

/**
 * POST Submit New Guard Deployment Request
 */
router.post('/apply', authenticate, async (req, res) => {
  try {
    console.log("📥 Guard Application Received:", req.body);

    const {
      firstName,
      lastName,
      idNumber,
      email,
      phoneNumber,
      assignedShift,
      guardQuantity,
      totalAmount,
      locationArea,
      locationType,
      otherDescription,
      commencementDate
    } = req.body;

    // Validation
    if (!idNumber || String(idNumber).length !== 8) {
      return res.status(400).json({ 
        success: false,
        error: "ID Number must be exactly 8 digits" 
      });
    }

    if (!phoneNumber || String(phoneNumber).length !== 12) {
      return res.status(400).json({ 
        success: false,
        error: "Phone number must be exactly 12 digits" 
      });
    }

    if (!commencementDate) {
      return res.status(400).json({ 
        success: false,
        error: "Commencement date is required" 
      });
    }

    const db = req.app.get('dbPool');
    if (!db) {
      return res.status(500).json({ success: false, error: "Database connection error" });
    }

    const sqlQuery = `
      INSERT INTO guard_applications 
      (first_name, last_name, id_number, email, phone_number, 
       assigned_shift, guard_quantity, total_amount, location_area, 
       location_type, other_description, commencement_date, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
    `;

    const values = [
      firstName || '',
      lastName || '',
      idNumber,
      email,
      phoneNumber,
      assignedShift,
      guardQuantity,
      totalAmount,
      locationArea,
      locationType,
      otherDescription || '',
      commencementDate
    ];

    const [result] = await db.query(sqlQuery, values);

    console.log(`✅ Application Submitted Successfully! ID: ${result.insertId} | ${firstName} ${lastName}`);

    res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      applicationId: result.insertId
    });

  } catch (err) {
    console.error('❌ Application Submission Error:', err);
    res.status(500).json({
      success: false,
      error: "Failed to submit application. Please try again."
    });
  }
});

/**
 * GET All Guard Deployment Applications (For Admin & Director)
 */
router.get('/applications', authenticate, async (req, res) => {
  try {
    const db = req.app.get('dbPool');

    const sqlQuery = `
      SELECT 
        id,
        first_name,
        last_name,
        id_number,
        email,
        phone_number,
        assigned_shift,
        guard_quantity,
        total_amount,
        location_area,
        location_type,
        other_description,
        commencement_date,
        status,
        rejection_reason,
        reviewed_by,
        reviewed_at,
        created_at
      FROM guard_applications 
      ORDER BY created_at DESC
    `;

    const [applications] = await db.query(sqlQuery);

    const formattedApplications = applications.map(app => ({
      ...app,
      total_amount: parseFloat(app.total_amount || 0),
      commencement_date: app.commencement_date ? app.commencement_date.toISOString().split('T')[0] : null,
      created_at: app.created_at ? app.created_at.toISOString() : null,
      reviewed_at: app.reviewed_at ? app.reviewed_at.toISOString() : null,
    }));

    console.log(`📊 Fetched ${applications.length} applications`);

    res.json({
      success: true,
      count: applications.length,
      applications: formattedApplications
    });

  } catch (err) {
    console.error('❌ Error fetching applications:', err);
    res.status(500).json({
      success: false,
      error: "Failed to fetch applications",
      message: err.message
    });
  }
});

// ====================== APPLICATION STATUS MANAGEMENT ======================

/**
 * PATCH Update Application Status + Send Emails (HR + Applicant)
 */
router.patch('/applications/:id/status', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewerRole = 'Director', rejectionReason } = req.body;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: "Status must be 'Approved' or 'Rejected'"
      });
    }

    const db = req.app.get('dbPool');

    // Update the application
    const updateQuery = `
      UPDATE guard_applications 
      SET status = ?, 
          reviewed_by = ?, 
          reviewed_at = NOW(),
          rejection_reason = ?
      WHERE id = ?
    `;

    await db.query(updateQuery, [status, reviewerRole, rejectionReason || null, id]);

    // Fetch updated application details
    const [rows] = await db.query(`
      SELECT * FROM guard_applications WHERE id = ?
    `, [id]);

    const application = rows[0];

    if (!application) {
      return res.status(404).json({ success: false, error: "Application not found" });
    }

    const applicantName = `${application.first_name} ${application.last_name}`;
    const isApproved = status === 'Approved';

    // === EMAIL TO HR ===
    if (req.app.get('sendEmail')) {
      const hrEmailBody = `
        <h2>Guard Deployment Application ${status}</h2>
        <p><strong>Status:</strong> <b style="color:${isApproved ? 'green' : 'red'}">${status}</b></p>
        <p><strong>Applicant:</strong> ${applicantName}</p>
        <p><strong>ID Number:</strong> ${application.id_number}</p>
        <p><strong>Service:</strong> ${application.guard_quantity} Guards - ${application.assigned_shift} Shift</p>
        <p><strong>Total Amount:</strong> KSh ${parseFloat(application.total_amount).toLocaleString()}</p>
        <p><strong>Location:</strong> ${application.location_area} (${application.location_type})</p>
        <p><strong>Commencement Date:</strong> ${new Date(application.commencement_date).toLocaleDateString()}</p>
        ${rejectionReason ? `<p><strong>Rejection Reason:</strong> ${rejectionReason}</p>` : ''}
        <p><strong>Reviewed By:</strong> ${reviewerRole}</p>
      `;

      await req.app.get('sendEmail')({
        to: process.env.HR_EMAIL || 'hr@mansonsecurity.com',
        subject: `Application ${status} - ${applicantName}`,
        html: hrEmailBody
      });
    }

    // === EMAIL TO APPLICANT ===
    if (req.app.get('sendEmail') && application.email) {
      const applicantEmailBody = isApproved ? `
        <h2>Congratulations ${applicantName}!</h2>
        <p>Your Guard Deployment Application has been <strong style="color:green">APPROVED</strong>.</p>
        <p><strong>Application ID:</strong> #${application.id}</p>
        <p><strong>Service:</strong> ${application.guard_quantity} Guards - ${application.assigned_shift} Shift</p>
        <p><strong>Commencement Date:</strong> ${new Date(application.commencement_date).toLocaleDateString()}</p>
        <p>Our team will contact you shortly to finalize the deployment.</p>
        <p>Thank you for choosing Manson Security Services.</p>
      ` : `
        <h2>Application Update</h2>
        <p>Dear ${applicantName},</p>
        <p>Your Guard Deployment Application has been <strong style="color:red">REJECTED</strong>.</p>
        ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
        <p>Thank you for your interest in Manson Security Services.</p>
      `;

      await req.app.get('sendEmail')({
        to: application.email,
        subject: `Your Guard Deployment Application #${application.id} - ${status}`,
        html: applicantEmailBody
      });

      console.log(`📧 Email sent to applicant: ${application.email}`);
    }

    console.log(`✅ Application #${id} marked as ${status}`);

    res.json({
      success: true,
      message: `Application successfully ${status.toLowerCase()}.`,
      applicationId: id
    });

  } catch (err) {
    console.error('❌ Status Update Error:', err);
    res.status(500).json({
      success: false,
      error: "Failed to update application status"
    });
  }
});

// ====================== GUARD CHECKLIST ======================

/**
 * POST Submit Guard Checklist for a specific Patrol
 */
router.post('/checklist/:patrolId', authenticate, async (req, res) => {
  try {
    const { patrolId } = req.params;
    const { 
      uniform, id_card, torch, radio, gate_locked, 
      visitors_log, incident_report, remarks 
    } = req.body;

    const staffId = req.user?.staff_id || req.user?.id;

    console.log("🔍 Auth Debug - Full User:", req.user);
    console.log("🔍 Using staff_id:", staffId);

    if (!staffId) {
      return res.status(401).json({
        success: false,
        message: "Authentication failed. Staff ID not found."
      });
    }

    if (!patrolId || patrolId === ':patrolId') {
      return res.status(400).json({
        success: false,
        message: "Valid Patrol ID is required"
      });
    }

    const db = req.app.get('dbPool');
    if (!db) {
      return res.status(500).json({ success: false, message: "Database connection error" });
    }

    const checklistData = {
      uniform: Boolean(uniform),
      id_card: Boolean(id_card),
      torch: Boolean(torch),
      radio: Boolean(radio),
      gate_locked: Boolean(gate_locked),
      visitors_log: Boolean(visitors_log),
      incident_report: incident_report || '',
      remarks: remarks || ''
    };

    const sqlQuery = `
      INSERT INTO patrol_reports 
        (user_id, checklist, notes, report_time, status)
      VALUES (?, ?, ?, NOW(), 'Completed')
    `;

    const values = [
      staffId,                    
      JSON.stringify(checklistData),
      `Patrol Checklist - Patrol ID: ${patrolId}`,
    ];

    const [result] = await db.query(sqlQuery, values);

    console.log(`✅ Checklist submitted | Report ID: ${result.insertId} | Staff: ${staffId}`);

    res.status(201).json({
      success: true,
      message: "Checklist submitted successfully",
      reportId: result.insertId,
      patrolId: patrolId
    });

  } catch (err) {
    console.error('Checklist Submission Error:', err);
    res.status(500).json({
      success: false,
      message: err.message || "Failed to submit checklist"
    });
  }
});

/**
 * GET Get Checklist for a specific Patrol
 */
router.get('/checklist/:patrolId', authenticate, async (req, res) => {
  try {
    const { patrolId } = req.params;
    const userId = req.user.id;

    const db = req.app.get('dbPool');
    if (!db) {
      return res.status(500).json({ success: false, message: "Database connection error" });
    }

    const sqlQuery = `
      SELECT 
        id,
        user_id,
        checklist,
        notes,
        report_time,
        status,
        created_at
      FROM patrol_reports 
      WHERE user_id = ? 
        AND notes LIKE ?
      ORDER BY report_time DESC 
      LIMIT 1
    `;

    const [reports] = await db.query(sqlQuery, [userId, `%Patrol ID: ${patrolId}%`]);

    res.json({
      success: true,
      data: reports[0] || null,
      patrolId: patrolId
    });

  } catch (err) {
    console.error('Checklist Fetch Error:', err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch checklist"
    });
  }
});

module.exports = router;