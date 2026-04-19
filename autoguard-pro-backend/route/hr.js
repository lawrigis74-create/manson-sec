// routes/hr.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

// Get HR Statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    // Extra security: Only allow HR role
    if (req.user.role !== 'hr') {
      return res.status(403).json({ message: 'Access denied. HR only.' });
    }

    const today = new Date().toISOString().split('T')[0];

    const [statsRows] = await req.app.get('dbPool').query(`
      SELECT 
        (SELECT COUNT(*) FROM users) AS totalStaff,
        (SELECT COUNT(*) FROM users WHERE status = 'pending') AS pendingApprovals,
        (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)) AS newThisMonth,
        (SELECT COUNT(*) FROM attendance WHERE date = ? AND status = 'present') AS activeToday,
        (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)) AS recentRegistrations
      FROM dual
    `, [today]);

    const stats = statsRows[0] || {
      totalStaff: 0,
      pendingApprovals: 0,
      newThisMonth: 0,
      activeToday: 0,
      recentRegistrations: 0
    };

    res.json(stats);

  } catch (error) {
    console.error('HR Stats Error:', error);
    res.status(500).json({ message: 'Server error fetching HR stats' });
  }
});

// Get Recent Activity
router.get('/recent-activity', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'hr') {
      return res.status(403).json({ message: 'Access denied. HR only.' });
    }

    const [rows] = await req.app.get('dbPool').query(`
      SELECT 
        u.user_id AS id,
        u.first_name,
        u.surname,
        r.role_name AS role,
        u.status,
        u.created_at AS dateRegistered
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      ORDER BY u.created_at DESC
      LIMIT 8
    `);

    const activities = rows.map(user => ({
      id: user.id,
      message: `${user.status === 'approved' ? 'Registration approved' : 'New registration'}: ${user.first_name} ${user.surname} (${user.role})`,
      time: formatTimeAgo(user.dateRegistered),
      status: user.status || 'pending'
    }));

    res.json(activities.length ? activities : [
      { id: 1, message: "No recent activity yet", time: "Just now", status: "info" }
    ]);

  } catch (error) {
    console.error('Recent Activity Error:', error);
    res.status(500).json({ message: 'Server error fetching recent activity' });
  }
});

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + " hours ago";
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : days + " days ago";
}

module.exports = router;