// route/profile.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// ====================== MULTER SETUP FOR PROFILE PICTURE ======================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/profile_pictures';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userId = req.user?.staff_id || req.user?.user_id || 'unknown';
    cb(null, `profile-${userId}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) return cb(null, true);
    cb(new Error('Only JPG, JPEG, PNG and WebP images are allowed'));
  }
});

// ====================== GET PROFILE WITH ACTIVE ASSIGNMENT ======================
router.get('/', async (req, res) => {
  try {
    const staffId = req.user?.staff_id || req.user?.user_id || req.user?.id;

    if (!staffId) {
      console.log('❌ Profile route: No staff_id or user_id in token', req.user);
      return res.status(401).json({ 
        success: false, 
        message: 'User ID not found in authentication token' 
      });
    }

    // Performed a LEFT JOIN on the assignments table to grab deployment criteria
    const sqlQuery = `
      SELECT 
        u.staff_id,
        u.first_name,
        u.surname,
        CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS fullName,
        u.email,
        u.phone,
        u.national_id,
        u.profile_picture,
        u.role_id AS role,
        u.is_active,
        u.status AS user_status,
        a.zone,
        a.county,
        a.shift_type,
        a.contract_start,
        a.contract_end,
        a.status AS assignment_status,
        a.notes AS assignment_notes,
        COALESCE(a.zone, 'Manson Client Site') AS client_name, -- Dynamic fallback string
        COALESCE(a.zone, 'Assigned Post') AS site_name        -- Dynamic fallback string
      FROM users u
      LEFT JOIN assignments a ON u.staff_id = a.staff_id AND a.status = 'active'
      WHERE u.staff_id = ?
      ORDER BY a.id DESC 
      LIMIT 1
    `;

    const [rows] = await req.app.get('dbPool').query(sqlQuery, [staffId]);

    if (rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const user = rows[0];

    res.json({
      success: true,
      fullName: user.fullName.trim(),
      email: user.email,
      profilePicture: user.profile_picture 
        ? `/uploads/profile_pictures/${user.profile_picture}` 
        : null,
      staff_id: user.staff_id,
      national_id: user.national_id,
      role: user.role,
      
      // Assignment properties mapped to state structures safely
      zone: user.zone || null,
      county: user.county || null,
      shift_type: user.shift_type || null,
      contract_start: user.contract_start || null,
      contract_end: user.contract_end || null,
      client_name: user.client_name,
      site_name: user.site_name,
      site_id: user.zone ? `SITE-${user.zone.toUpperCase().replace(/\s+/g, '')}` : null,
      
      user: user
    });

  } catch (err) {
    console.error('❌ Profile GET error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile data along with deployment details' 
    });
  }
});

// ====================== UPDATE PROFILE ======================
router.put('/', upload.single('profilePicture'), async (req, res) => {
  try {
    const staffId = req.user?.staff_id || req.user?.user_id || req.user?.id;

    if (!staffId) {
      return res.status(401).json({ 
        success: false, 
        message: 'No staff_id in token' 
      });
    }

    const { fullName, email } = req.body;
    let profilePicturePath = null;

    if (req.file) {
      profilePicturePath = req.file.filename;
    }

    const updateFields = [];
    const params = [];

    if (fullName) {
      const nameParts = fullName.trim().split(/\s+/);
      const first_name = nameParts[0] || '';
      const surname = nameParts.slice(1).join(' ') || '';

      updateFields.push('first_name = ?', 'surname = ?');
      params.push(first_name, surname);
    }

    if (email) {
      updateFields.push('email = ?');
      params.push(email);
    }

    if (profilePicturePath) {
      updateFields.push('profile_picture = ?');
      params.push(profilePicturePath);
    }

    if (updateFields.length > 0) {
      params.push(staffId);

      await req.app.get('dbPool').query(`
        UPDATE users 
        SET ${updateFields.join(', ')}
        WHERE staff_id = ?
      `, params);

      console.log(`✅ Profile updated for staff_id: ${staffId}`);
    }

    res.json({ 
      success: true, 
      message: 'Profile updated successfully',
      profilePicture: profilePicturePath ? `/uploads/profile_pictures/${profilePicturePath}` : undefined
    });

  } catch (err) {
    console.error('❌ Profile PUT error:', err);
    res.status(500).json({ 
      success: false, 
      message: err.message || 'Failed to update profile' 
    });
  }
});

module.exports = router;