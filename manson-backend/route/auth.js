// routes/auth.js - Cleaned & Fully Fixed with Google Auth Integrated
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs'); 
const { OAuth2Client } = require('google-auth-library');

// Cleaned up single import statement
const { transporter, sendWelcomeEmail } = require('../config/emailConfig');

const router = express.Router();

// Fallback token signature verification constant to maintain alignment with your configuration
const JWT_SECRET_FALLBACK = process.env.JWT_SECRET || 'your-secret-key-change-me';

// Initializes the Google verification client using your environment settings
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Multer Setup - Disk Storage
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// ====================== GOOGLE OAUTH LOGIN ======================
router.post('/google', async (req, res) => {
  const { token } = req.body || {};
  const dbPool = req.app.get('dbPool'); 

  if (!token) {
    return res.status(400).json({ success: false, message: 'Google verification token is required' });
  }

  try {
    // 1. Validate the integrity of the token directly via Google API
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    
    const { email, sub: googleId, picture } = ticket.getPayload();
    console.log('🌐 Google Login attempt for:', email.trim().toLowerCase());

    // 2. Query system records with the Roles table JOIN to locate staff entries matching this profile
    const [rows] = await dbPool.query(
      `SELECT 
        u.staff_id,
        u.national_id,
        u.first_name,
        u.surname,
        u.email,
        u.is_active,
        u.status,
        u.google_id,
        u.phone,
        u.zone,
        u.default_site_id,
        r.role_name as role
       FROM users u 
       LEFT JOIN roles r ON u.role_id = r.role_id 
       WHERE u.google_id = ? OR u.email = ?`,
      [googleId, email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'This Google email is not registered under any Manson Security staff profile.' 
      });
    }

    const user = rows[0];

    // 3. Evaluate operational account lifecycle flags
    if (user.is_active !== 1 || user.status !== 'approved') {
      return res.status(403).json({ 
        success: false, 
        message: 'Account is inactive or awaiting approval.' 
      });
    }

    // 4. Update the user record with the Google ID if this is their first Google sign-in
    if (!user.google_id) {
      await dbPool.query(
        'UPDATE users SET google_id = ?, profile_picture = COALESCE(profile_picture, ?) WHERE staff_id = ?', 
        [googleId, picture, user.staff_id]
      );
    }

    // 5. PACK DATA: Formatted explicitly to match what middleware/auth.js expects to decode
    const tokenPayload = {
      staff_id: user.staff_id,
      national_id: user.national_id,
      first_name: user.first_name, 
      surname: user.surname,
      email: user.email,
      phone: user.phone,
      role: user.role,             
      zone: user.zone,
      site_id: user.default_site_id
    };

    // 6. Sign the app session token using your exact .env secret string
    const appToken = jwt.sign(
      tokenPayload,
      JWT_SECRET_FALLBACK,
      { expiresIn: '24h' }
    );

    console.log('✅ Google Login successful → staff_id:', user.staff_id);

    // 7. Return user payload back to frontend context
    return res.json({
      success: true,
      token: appToken,
      user: {
        staff_id: user.staff_id,
        first_name: user.first_name,
        surname: user.surname,
        email: user.email,
        role: user.role,
        profile_picture: picture
      }
    });

  } catch (error) {
    console.error('❌ Google System Verification processing error:', error);
    return res.status(401).json({ success: false, message: 'Google verification failed or expired.' });
  }
});

// ====================== TRADITIONAL STAFF LOGIN ======================
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Email and password are required' 
    });
  }

  try {
    console.log('🔑 Login attempt for:', email.trim().toLowerCase());

    const [rows] = await req.app.get('dbPool').query(
      `SELECT 
        u.staff_id,
        u.national_id,
        u.first_name,
        u.surname,
        u.email,
        u.password,
        u.is_active,
        u.status,
        r.role_name as role
       FROM users u 
       LEFT JOIN roles r ON u.role_id = r.role_id 
       WHERE u.email = ?`,
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    const user = rows[0];

    if (user.is_active !== 1 || user.status !== 'approved') {
      return res.status(403).json({ 
        success: false, 
        message: 'Account is inactive or awaiting approval.' 
      });
    }

    // HR Demo Bypass
    if (email.trim().toLowerCase() === 'hr@mansonsecurity.com' && password === 'hr123') {
      const token = jwt.sign(
        { 
          staff_id: user.staff_id,
          national_id: user.national_id,
          first_name: user.first_name,
          surname: user.surname,
          email: user.email,
          role: user.role 
        },
        JWT_SECRET_FALLBACK,
        { expiresIn: '8h' }
      );

      return res.json({ 
        success: true, 
        token, 
        user: { 
          staff_id: user.staff_id,
          first_name: user.first_name,
          surname: user.surname,
          email: user.email,
          role: user.role 
        }
      });
    }

    const match = await bcrypt.compare(password, user.password || '');
    if (!match) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Main JWT with staff_id
    const token = jwt.sign(
      { 
        staff_id: user.staff_id,
        national_id: user.national_id,
        first_name: user.first_name,
        surname: user.surname,
        email: user.email,
        role: user.role 
      },
      JWT_SECRET_FALLBACK,
      { expiresIn: '24h' }
    );

    console.log('✅ Login successful → staff_id:', user.staff_id);

    res.json({ 
      success: true, 
      token, 
      user: { 
        staff_id: user.staff_id,
        first_name: user.first_name,
        surname: user.surname,
        email: user.email,
        role: user.role 
      }
    });

  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login' 
    });
  }
});

// ====================== REGISTER / SIGNUP ======================
router.post('/signup', 
  upload.fields([
    { name: 'idFront', maxCount: 1 },
    { name: 'idBack', maxCount: 1 },
    { name: 'spouseId', maxCount: 1 },
    { name: 'supportDocs', maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      console.log("=== SIGNUP BODY ===", req.body);
      console.log("=== SIGNUP FILES ===", req.files);

      const { 
        firstName, surname, email, password, role, phone, idNumber, dob, gender,
        residenceCounty, homeCounty, maritalStatus, schoolLevel, nativeLanguage,
        whyManson, description, howDidYouKnow, refereeFirstName, refereeLastName,
        refereeIdNumber, refereePhone, relationship
      } = req.body;

      if (!email || !password) {
        return res.status(400).json({ 
          success: false, 
          message: "Email and password required"
        });
      }

      const [existing] = await req.app.get('dbPool').query('SELECT * FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(400).json({ success: false, message: "User already exists" });
      }

      // Safely extract paths from req.files if uploaded
      const idFrontPath = req.files['idFront'] ? req.files['idFront'][0].path : null;
      const idBackPath = req.files['idBack'] ? req.files['idBack'][0].path : null;
      const spouseIdPath = req.files['spouseId'] ? req.files['spouseId'][0].path : null;
      
      // Store support documents array as stringified JSON paths or simple lists
      const supportDocsPaths = req.files['supportDocs'] 
        ? JSON.stringify(req.files['supportDocs'].map(f => f.path)) 
        : null;

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const staffId = 'Mssl-' + Date.now(); 

      const concatenatedRefereeName = `${refereeFirstName || ''} ${refereeLastName || ''}`.trim();

      await req.app.get('dbPool').query(
        `INSERT INTO users (
          staff_id, first_name, surname, email, password, role_id, 
          phone, national_id, dob, gender, description, 
          residence_county, home_county, marital_status, 
          school_level, native_language, why_manson, 
          how_did_you_know, referee_name, referee_national_id, referee_phone,
          id_front, id_back, spouse_id, support_docs, status
        ) 
        VALUES (?, ?, ?, ?, ?, 
                (SELECT role_id FROM roles WHERE role_name = ?), 
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [
          staffId, firstName, surname, email.toLowerCase(), hashedPassword, 
          role, phone, idNumber, dob, gender, description,
          residenceCounty, homeCounty, maritalStatus, 
          schoolLevel, nativeLanguage, whyManson, 
          howDidYouKnow, concatenatedRefereeName, refereeIdNumber, refereePhone,
          idFrontPath, idBackPath, spouseIdPath, supportDocsPaths
        ]
      );

      res.status(201).json({ 
        success: true, 
        message: "Registration successful! Awaiting approval." 
      });

    } catch (err) {
      console.error('❌ Signup error:', err);
      res.status(500).json({ success: false, message: "Server error during signup" });
    }
  }
);

// ====================== FORGOT PASSWORD ======================
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const [rows] = await req.app.get('dbPool').query(
      'SELECT staff_id, first_name FROM users WHERE email = ?', 
      [email.toLowerCase().trim()]
    );

    if (rows.length > 0) {
      const user = rows[0];
      
      // ✅ FIXED: Added global fallback to prevent runtime string validation crashes
      const resetToken = jwt.sign(
        { staff_id: user.staff_id },
        JWT_SECRET_FALLBACK,
        { expiresIn: '15m' }
      );

      // ✅ FIXED: Dynamic environment target resolution (Falls back to local if not structured in .env)
      const clientBaseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const resetUrl = `${clientBaseUrl}/reset-password?token=${resetToken}`;
      
      await transporter.sendMail({
        from: '"Manson Security" <no-reply@mansonsecurity.com>',
        to: email,
        subject: "Password Reset Request",
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; color: #0a3d21; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2>Hello, ${user.first_name}</h2>
            <p>You requested a password reset for your Manson Security account.</p>
            <p>Click the button below to set a new password. This link is valid for 15 minutes:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                 Reset Password
              </a>
            </div>
            <p style="font-size: 12px; color: #64748b;">If you didn't request this, you can safely ignore this email.</p>
          </div>
        `
      });
    }

    res.json({ success: true, message: "Reset link sent!" });

  } catch (error) {
    console.error("Email Error:", error);
    res.status(500).json({ success: false, message: "Error sending email" });
  }
});

// ====================== UPDATE/RESET PASSWORD ======================
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword || newPassword.trim().length < 6) {
    return res.status(400).json({ success: false, message: "Invalid input or password too short." });
  }

  try {
    // Verify the token has not expired or been tampered with
    const decoded = jwt.verify(token, JWT_SECRET_FALLBACK);
    const staffId = decoded.staff_id;

    // Hash the new password safely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update the database record
    const [result] = await req.app.get('dbPool').query(
      'UPDATE users SET password = ?, updated_at = NOW() WHERE staff_id = ?',
      [hashedPassword, staffId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    res.json({ success: true, message: "Password updated successfully!" });

  } catch (error) {
    console.error("Reset Password Error:", error);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: "Your reset link has expired. Please request a new one." });
    }
    res.status(401).json({ success: false, message: "Invalid token validation." });
  }
});

// ====================== APPLICATION QUERIES ======================
router.get('/applications', async (req, res) => {
  try {
    const [applications] = await req.app.get('dbPool').query(`
      SELECT 
        u.staff_id,
        u.first_name AS firstName,
        u.surname,
        u.email,
        u.phone,
        u.national_id AS idNumber,
        u.dob,
        u.gender,
        r.role_name AS role,
        u.description,
        u.why_manson AS whyManson,
        u.school_level AS schoolLevel,
        u.native_language AS nativeLanguage,
        u.residence_county AS residenceCounty,
        u.home_county AS homeCounty,
        u.marital_status AS maritalStatus,
        u.how_did_you_know AS howDidYouKnow,
        u.referee_name AS refereeName,
        u.referee_national_id AS refereeIdNumber,
        u.referee_phone AS refereePhone,
        u.status,
        u.created_at AS createdAt,
        u.id_front AS idFrontPath,
        u.id_back AS idBackPath,
        u.spouse_id AS spouseIdPath,
        u.support_docs AS supportDocsPaths,
        u.client_Location AS clientLocation,
        u.about_me
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      ORDER BY u.created_at DESC
    `);

    res.json({
      success: true,
      count: applications.length,
      data: applications
    });

  } catch (err) {
    console.error('❌ Error fetching applications:', err);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching applications',
      error: err.message
    });
  }
});

// SERVE UPLOADED FILES
router.use('/uploads', express.static(uploadsDir));

// APPROVE APPLICATION 
router.put('/applications/:staff_id/approve', async (req, res) => {
  try {
    const { staff_id } = req.params;

    const [result] = await req.app.get('dbPool').query(
      `UPDATE users 
       SET status = 'approved', 
           is_active = 1,
           updated_at = NOW()
       WHERE staff_id = ?`,
      [staff_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      message: 'Application approved successfully'
    });

  } catch (err) {
    console.error('❌ Approve error:', err);
    res.status(500).json({
      success: false,
      message: 'Server error while approving application'
    });
  }
});

// REJECT APPLICATION 
router.put('/applications/:staff_id/reject', async (req, res) => {
  try {
    const { staff_id } = req.params;

    const [result] = await req.app.get('dbPool').query(
      `UPDATE users 
       SET status = 'rejected', 
           is_active = 0,
           updated_at = NOW()
       WHERE staff_id = ?`,
      [staff_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      message: 'Application rejected successfully'
    });

  } catch (err) {
    console.error('❌ Reject error:', err);
    res.status(500).json({
      success: false,
      message: 'Server error while rejecting application'
    });
  }
});

// ADMIN: FORCE CHANGE USER PASSWORD
router.patch('/admin/users/:staff_id/password', async (req, res) => {
  const { staff_id } = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.trim().length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.'
    });
  }

  try {
    console.log(`🔐 Admin resetting password for staff_id: ${staff_id}`);

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const [result] = await req.app.get('dbPool').query(
      `UPDATE users 
       SET password = ?, 
           must_change_password = 1,
           updated_at = NOW()
       WHERE staff_id = ?`,
      [hashedPassword, staff_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.'
      });
    }

    res.json({
      success: true,
      message: 'User password updated successfully. They will be prompted to change it on next login.'
    });

  } catch (err) {
    console.error('❌ Admin password reset error:', err);
    res.status(500).json({
      success: false,
      message: 'Server error while resetting user password.'
    });
  }
});

module.exports = router;