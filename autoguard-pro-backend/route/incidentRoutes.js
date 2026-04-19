// route/incidentRoutes.js
const express = require('express');
const multer = require('multer');
const path = require('path');

const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ====================== MULTER SETUP ======================
const uploadDir = 'uploads/incidents';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// ====================== DB POOL MIDDLEWARE ======================
router.use((req, res, next) => {
  req.dbPool = req.app.get('dbPool');   // Make sure you set this in server.js
  if (!req.dbPool) {
    return res.status(500).json({ success: false, message: 'Database connection error' });
  }
  next();
});

// ====================== GET ALL INCIDENTS ======================
router.get('/', authenticate, async (req, res) => {
  try {
    const [incidents] = await req.dbPool.query(`
      SELECT 
        id,
        title,
        description,
        incident_type AS incidentType,
        location,
        incident_date AS incidentDate,
        reported_by,
        created_at,
        status,
        images
      FROM incidents 
      ORDER BY created_at DESC
    `);

    res.json(incidents || []);
  } catch (error) {
    console.error("❌ Error fetching incidents:", error);
    res.status(500).json({ success: false, message: "Failed to fetch incidents" });
  }
});

// ====================== GET MY INCIDENTS ======================
router.get('/my', authenticate, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [incidents] = await req.dbPool.query(`
      SELECT 
        id, 
        title, 
        description, 
        incident_type AS incidentType,
        location, 
        incident_date AS incidentDate, 
        created_at, 
        status,
        images
      FROM incidents 
      WHERE reported_by = ?
      ORDER BY created_at DESC
    `, [userId]);

    res.json(incidents || []);
  } catch (error) {
    console.error("❌ Error fetching my incidents:", error);
    res.status(500).json({ success: false, message: "Failed to fetch your incidents" });
  }
});

// ====================== CREATE NEW INCIDENT ======================
router.post(
  '/', 
  authenticate, 
  upload.array('images', 5), 
  async (req, res) => {
    try {
      const { title, description, incidentType, location, incidentDate } = req.body;
      const userId = req.user.user_id;
      const imagePaths = req.files ? req.files.map(file => `/uploads/incidents/${file.filename}`) : [];

      if (!title?.trim() || !description?.trim() || !location?.trim()) {
        return res.status(400).json({ 
          success: false, 
          message: "Title, description and location are required" 
        });
      }

      const [result] = await req.dbPool.query(`
        INSERT INTO incidents 
        (title, description, incident_type, location, incident_date, reported_by, images, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())
      `, [
        title.trim(),
        description.trim(),
        incidentType || 'security',
        location.trim(),
        incidentDate || new Date().toISOString().split('T')[0],
        userId,
        JSON.stringify(imagePaths)
      ]);

      const newIncident = {
        id: result.insertId,
        title: title.trim(),
        description: description.trim(),
        incidentType: incidentType || 'security',
        location: location.trim(),
        incidentDate: incidentDate || new Date().toISOString().split('T')[0],
        images: imagePaths,
        status: 'pending'
      };

      // Real-time notification
      const io = req.app.get('io');
      if (io) io.emit('new-incident', newIncident);

      console.log(`✅ Incident #${result.insertId} created by user ${userId}`);

      res.status(201).json({
        success: true,
        message: "Incident reported successfully",
        data: newIncident
      });

    } catch (error) {
      console.error("❌ Incident creation error:", error);

      if (error instanceof multer.MulterError) {
        return res.status(400).json({ success: false, message: error.message });
      }

      res.status(500).json({
        success: false,
        message: "Failed to report incident. Please try again."
      });
    }
  }
);

module.exports = router;