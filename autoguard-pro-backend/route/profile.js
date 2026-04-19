// routes/profile.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();
const db = require('../config/db');                    // Your MySQL pool
const { authenticate } = require('../middleware/auth');

// ==================== MULTER SETUP FOR PROFILE PICTURE ====================
// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads/profile_pictures');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max file size
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// ==================== GET /api/profile - Fetch current user's profile ====================
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.user_id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User ID not found in token' 
      });
    }

    const [rows] = await db.execute(`
      SELECT 
        u.user_id,
        u.first_name,
        u.surname,
        u.email,
        u.phone,
        u.national_id,
        u.dob,
        u.status,
        u.role_id,
        u.profile_picture,
        COALESCE(r.role_name, 'Unknown') AS role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ?
    `, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const user = rows[0];

    res.json({
      user_id: user.user_id,
      first_name: user.first_name,
      surname: user.surname,
      email: user.email,
      phone: user.phone,
      national_id: user.national_id,
      dob: user.dob,
      status: user.status,
      role_id: user.role_id,
      role_name: user.role_name,
      profile_picture: user.profile_picture,
      // Also include role from token as fallback
      role: req.user.role
    });

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile' 
    });
  }
});

// ==================== PUT /api/profile - Update profile (with image upload) ====================
router.put('/', authenticate, upload.single('profilePicture'), async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { fullName, email } = req.body;   // Changed to match frontend (fullName instead of first_name + surname)

    if (!fullName || !email) {
      return res.status(400).json({
        success: false,
        message: 'Full name and email are required'
      });
    }

    // Split fullName into first_name and surname
    const nameParts = fullName.trim().split(' ');
    const first_name = nameParts[0] || fullName;
    const surname = nameParts.slice(1).join(' ') || '';

    let profilePicturePath = null;

    // If a new image was uploaded
    if (req.file) {
      profilePicturePath = `/uploads/profile_pictures/${req.file.filename}`;
    }

    // Update user in database
    const [result] = await db.execute(`
      UPDATE users 
      SET 
        first_name = ?,
        surname = ?,
        email = ?,
        profile_picture = COALESCE(?, profile_picture),
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `, [first_name, surname, email, profilePicturePath, userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    res.json({ 
      success: true,
      message: 'Profile updated successfully',
      profile_picture: profilePicturePath || null
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to update profile' 
    });
  }
});

module.exports = router;