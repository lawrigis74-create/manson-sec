// route/index.js
const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/auth');

// Import Routes
const usersRoutes = require('./users');
const authRoutes = require('./auth');
const advancesRoutes = require('./advance');
const chequeRoutes = require('./chequeRoutes');
const hrRoutes = require('./hr');
const incidentRoutes = require('./incidentRoutes');
const profileRoutes = require('./profile');
const settingsRoutes = require('./settings');
const clientsRoutes = require('./clients');
const reportRoutes = require('./reportRoutes');
const shiftRoutes = require('./shiftRoutes');
const visitorBadgeRoutes = require('./visitorBadgeRoute');
const obRoutes = require('./obRoute');
const sitesRoutes = require('./siteRoutes');
const dashboardRoutes = require('./dashboard'); 
const patrolRoutes = require('./patrolRoute');
const geolocationRoutes = require('./geolocationRoutes');
const visitorsRoutes = require('./visitorsRoutes');
const attendanceRoutes = require('./attendanceRoutes');
const guardRoutes = require('./guard');
const assignmentsRoutes = require('./assignments');
const LeavesRoutes = require('./Leaves');
const VisitorRoutes = require('./visitorRoutes'); 
const complaintsRoutes = require('./complaintsRoute'); 

// ====================== PUBLIC ROUTES (No Authentication) ======================

console.log("🔓 Mounting PUBLIC routes...");

router.post('/users/signup', (req, res, next) => {
    console.log("✅ Public /users/signup route HIT");
    usersRoutes(req, res, next);
});

console.log("✅ Public routes mounted successfully");

// ====================== PROTECTED ROUTES ======================

console.log("🔒 Mounting protected routes...");

router.use('/auth', authRoutes);

router.use('/advances', authenticate, advancesRoutes);
router.use('/cheques', authenticate, chequeRoutes);
router.use('/hr', authenticate, hrRoutes);
router.use('/incidents', authenticate, incidentRoutes);
router.use('/profile', authenticate, profileRoutes);
router.use('/settings', authenticate, settingsRoutes);
router.use('/clients', authenticate, clientsRoutes);
router.use('/reports', authenticate, reportRoutes);
router.use('/shifts', authenticate, shiftRoutes);
router.use('/ob', authenticate, obRoutes);
router.use('/sites', authenticate, sitesRoutes);
router.use('/visitor-badges', authenticate, visitorBadgeRoutes);

// FIXED: Changed /patrolRoute to /patrols and /patrol to resolve frontend 404s
router.use('/patrols', authenticate, patrolRoutes);
router.use('/patrol', authenticate, patrolRoutes);

router.use('/geolocation', authenticate, geolocationRoutes);
router.use('/visitors', authenticate, visitorsRoutes);
router.use('/attendance', authenticate, attendanceRoutes);
router.use('/dashboard', authenticate, dashboardRoutes);
router.use('/assignments', authenticate, assignmentsRoutes);

// FIXED: Added missing forward slash to /Leaves
router.use('/Leaves', authenticate, LeavesRoutes);

router.use('/visitor', authenticate, VisitorRoutes); 
router.use('/complaints', authenticate, complaintsRoutes); 

// FIXED: Added fallback singular /guard route to match frontend calls if needed
router.use('/guards', authenticate, guardRoutes);
router.use('/guard', authenticate, guardRoutes);

router.use('/users', usersRoutes);

console.log("✅ All routes mounted successfully");

module.exports = router;