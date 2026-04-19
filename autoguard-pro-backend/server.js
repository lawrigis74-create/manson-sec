// server.js
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Server } = require('socket.io');
const http = require('http');

const { authenticate } = require('./middleware/auth');

dotenv.config();

const app = express();
const server = http.createServer(app);

// ==================== SOCKET.IO SETUP ====================
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      // Allowed origins for development and production
      const allowedOrigins = [
        'http://localhost:5173',           // Local frontend (Vite/React)
        'http://localhost:3000',
        process.env.FRONTEND_URL           // Your deployed frontend on Railway/Vercel/etc.
      ].filter(Boolean);                   // Remove undefined values

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true
  }
});

// ==================== MIDDLEWARE ====================
app.use(cors({
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:3000',
      process.env.FRONTEND_URL
    ].filter(Boolean);

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
// ==================== DATABASE CONNECTION ====================
let dbPool;

async function initializeDatabase() {
  try {
    dbPool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'Vq3x5p@2022.',
      database: process.env.DB_NAME || 'autoguard_pro_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 15000,
      timezone: 'Z'
    });

    const connection = await dbPool.getConnection();
    console.log('✅ MySQL pool connected successfully');
    connection.release();

    await dbPool.query('SELECT 1 AS connection_test');
    console.log('✅ Database test query successful');
  } catch (err) {
    console.error('❌ Failed to initialize MySQL pool:', err.message);
    process.exit(1);
  }
}

// ==================== SOCKET.IO EVENTS ====================
io.on('connection', (socket) => {
  console.log(`🔌 User connected: ${socket.id}`);

  socket.on('initiate-advance-window', (data) => {
    console.log('Advance window initiated');
    io.emit('advance-window-initiated', data);

    setTimeout(() => {
      console.log('Auto-closing advance window after 48 hours');
      io.emit('advance-window-closed');
    }, 48 * 60 * 60 * 1000);
  });

  socket.on('close-advance-window', () => {
    console.log('HR closed the advance window');
    io.emit('advance-window-closed');
  });

  socket.on('new-advance-application', (newApp) => {
    io.emit('new-advance-application', newApp);
  });

  socket.on('advance-approved', (data) => {
    io.emit('advance-approved', data);
  });

  socket.on('guard-movement', (data) => {
    io.emit('guard-updated', data);
  });

  socket.on('new-incident', (data) => {
    io.emit('new-incident', data);
  });

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room: ${roomId}`);
  });

  socket.on('sendMessage', (data) => {
    const message = {
      id: Date.now(),
      sender_id: data.sender_id,
      sender_name: data.sender_name,
      receiver_id: data.receiver_id || null,
      room_id: data.room_id,
      message: data.message,
      timestamp: new Date().toISOString(),
      role: data.role
    };
    io.to(data.room_id).emit('receiveMessage', message);
  });

  socket.on('disconnect', () => {
    console.log(`❌ User disconnected: ${socket.id}`);
  });
});

// ==================== HEALTH CHECK ====================
app.get('/health', async (req, res) => {
  try {
    await dbPool.query('SELECT 1');
    res.json({ 
      status: 'ok', 
      port: 5001,
      timestamp: new Date().toISOString() 
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// ==================== AUTH ROUTES ====================
app.post('/api/auth/register', async (req, res) => {
  const {
    first_name, surname, email, password, role = 'Employee',
    phone, national_id, dob, age, school_level, native_language,
    resident_county, home_county, referee_name, referee_national_id, referee_phone
  } = req.body;

  if (!first_name || !surname || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'First name, surname, email and password are required' 
    });
  }

  try {
    const [existing] = await dbPool.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Email already registered' 
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [roleRows] = await dbPool.query('SELECT role_id FROM roles WHERE role_name = ?', [role]);
    if (roleRows.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Role '${role}' not found` 
      });
    }
    const role_id = roleRows[0].role_id;

    const [result] = await dbPool.query(`
      INSERT INTO users (
        first_name, surname, email, password, role_id, phone, national_id, dob, age,
        school_level, native_language, resident_county, home_county,
        referee_name, referee_national_id, referee_phone,
        is_active, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', NOW())
    `, [
      first_name, surname, email, hashedPassword, role_id,
      phone || null, national_id || null, dob || null, age || null,
      school_level || null, native_language || null,
      resident_county || null, home_county || null,
      referee_name || null, referee_national_id || null, referee_phone || null
    ]);

    res.status(201).json({ 
      success: true,
      message: 'Registration successful. Awaiting Director approval.',
      user: { user_id: result.insertId, first_name, surname, email, role }
    });

  } catch (err) {
    console.error('Registration error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ 
        success: false, 
        message: 'Email or National ID already exists' 
      });
    }
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed' 
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Email and password are required' 
    });
  }

  try {
    const [rows] = await dbPool.query(
      `SELECT u.*, r.role_name 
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
        message: 'Account is inactive or awaiting approval' 
      });
    }

    // HR Demo Bypass
    if (email.trim().toLowerCase() === 'hr@mansonsecurity.com' && password === 'hr123') {
      const token = jwt.sign(
        { 
          user_id: user.user_id, 
          first_name: user.first_name,
          surname: user.surname,
          email: user.email, 
          role: user.role_name 
        },
        process.env.JWT_SECRET || 'your-secret-key-change-me',
        { expiresIn: '8h' }
      );

      return res.json({ 
        success: true,
        token, 
        user: { 
          user_id: user.user_id, 
          first_name: user.first_name, 
          surname: user.surname, 
          email: user.email, 
          role: user.role_name 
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

    const token = jwt.sign(
      { 
        user_id: user.user_id, 
        first_name: user.first_name,
        surname: user.surname,
        email: user.email, 
        role: user.role_name 
      },
      process.env.JWT_SECRET || 'your-secret-key-change-me',
      { expiresIn: '8h' }
    );

    res.json({ 
      success: true,
      token, 
      user: { 
        user_id: user.user_id, 
        first_name: user.first_name, 
        surname: user.surname, 
        email: user.email, 
        role: user.role_name 
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
});

// ==================== PROFILE ROUTES ====================
const profileRoutes = require('./route/profile');
app.use('/api/profile', authenticate, profileRoutes);

// ==================== SETTINGS ROUTES ====================
app.get('/api/settings', authenticate, async (req, res) => {
  try {
    const [rows] = await dbPool.query(
      `SELECT 
         user_id, first_name, surname, email, 
         COALESCE(user_settings, '{}') as user_settings,
         profile_picture
       FROM users 
       WHERE user_id = ?`,
      [req.user.user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = rows[0];
    const settings = typeof user.user_settings === 'string' 
      ? JSON.parse(user.user_settings) 
      : user.user_settings || {};

    res.json({
      success: true,
      fullName: `${user.first_name} ${user.surname}`,
      email: user.email,
      profilePicture: user.profile_picture,
      settings: {
        language: settings.language || 'en',
        notifications: settings.notifications !== false,
        darkMode: settings.darkMode || false,
      }
    });
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ success: false, message: 'Failed to load settings' });
  }
});

app.put('/api/settings', authenticate, async (req, res) => {
  try {
    const { language, notifications, darkMode, ...otherSettings } = req.body;

    const newSettings = {
      language: language || 'en',
      notifications: notifications !== undefined ? notifications : true,
      darkMode: darkMode || false,
      ...otherSettings
    };

    await dbPool.query(
      `UPDATE users 
       SET user_settings = ? 
       WHERE user_id = ?`,
      [JSON.stringify(newSettings), req.user.user_id]
    );

    res.json({
      success: true,
      message: 'Settings updated successfully'
    });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
});

// ==================== CLIENT ROUTES ====================
const clientRouter = express.Router();

clientRouter.get('/', authenticate, async (req, res) => {
  try {
    const [clients] = await dbPool.query(`
      SELECT 
        site_id,
        company_name,
        contact_name,
        email,
        phone,
        primary_phone,
        address,
        property_location,
        latitude,
        longitude,
        role,
        status,
        created_at,
        updated_at
      FROM clients
      ORDER BY created_at DESC
    `);

    res.json(clients);
  } catch (error) {
    console.error("❌ Error fetching clients:", error);
    res.status(500).json({ message: "Failed to fetch clients" });
  }
});

clientRouter.post('/register', authenticate, async (req, res) => {
  const {
    company_name, contact_name, email, phone, primary_phone,
    address, property_location, latitude, longitude, password,
    role = 'client', status = 'active'
  } = req.body;

  try {
    if (!company_name || !contact_name || !email || !phone || !property_location || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const [existing] = await dbPool.query('SELECT site_id FROM clients WHERE email = ?', [email.toLowerCase().trim()]);

    if (existing.length > 0) {
      return res.status(409).json({ message: "A client with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await dbPool.query(`
      INSERT INTO clients 
      (company_name, contact_name, email, phone, primary_phone, address, 
       property_location, latitude, longitude, password, role, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      company_name.trim(), contact_name.trim(), email.toLowerCase().trim(),
      phone.trim(), primary_phone?.trim() || phone.trim(), address?.trim() || null,
      property_location.trim(), latitude ? parseFloat(latitude) : null,
      longitude ? parseFloat(longitude) : null, hashedPassword, role, status
    ]);

    const [newClient] = await dbPool.query(
      `SELECT site_id, company_name, contact_name, email, phone, property_location, status 
       FROM clients WHERE id = ?`, 
      [result.insertId]
    );

    res.status(201).json(newClient[0]);

  } catch (error) {
    console.error("❌ Client Registration Error:", error);
    res.status(500).json({ message: "Failed to register client" });
  }
});

clientRouter.delete('/:site_id', authenticate, async (req, res) => {
  const { site_id } = req.params;
  try {
    const [result] = await dbPool.query('DELETE FROM clients WHERE site_id = ?', [site_id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Client not found' });
    }
    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ message: 'Failed to delete client' });
  }
});

app.use('/api/clients', clientRouter);

// ==================== DASHBOARD API ROUTES ====================

app.get('/api/dashboard/stats', authenticate, async (req, res) => {
  try {
    const [clients] = await dbPool.query('SELECT COUNT(*) as total FROM clients');
    const [staff] = await dbPool.query('SELECT COUNT(*) as total FROM users');
    const [guards] = await dbPool.query(`
      SELECT COUNT(*) as total FROM users 
      WHERE role_id = (SELECT role_id FROM roles WHERE role_name = 'Guard' LIMIT 1)
    `);
    
    const [pendingAdvances] = await dbPool.query("SELECT COUNT(*) as total FROM staff_advances WHERE status = 'pending'");
    const [pendingIncidents] = await dbPool.query("SELECT COUNT(*) as total FROM incidents WHERE status = 'pending'");
    const [openTickets] = await dbPool.query("SELECT COUNT(*) as total FROM support_tickets WHERE status IN ('pending', 'in_progress')");
    
    const today = new Date().toISOString().split('T')[0];
    const [todayAttendance] = await dbPool.query("SELECT COUNT(*) as total FROM attendance WHERE date = ? AND status = 'present'", [today]);
    
    const [activeShifts] = await dbPool.query("SELECT COUNT(*) as total FROM shift_assignments");

    res.json({
      totalClients: clients[0].total,
      totalStaff: staff[0].total,
      totalGuards: guards[0].total,
      pendingAdvances: pendingAdvances[0].total,
      pendingIncidents: pendingIncidents[0].total,
      openTickets: openTickets[0].total,
      todayAttendance: todayAttendance[0].total,
      activeShifts: activeShifts[0].total,
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard stats' });
  }
});

app.get('/api/dashboard/recent-activity', authenticate, async (req, res) => {
  try {
    const [advances] = await dbPool.query(`
      SELECT 'advance' as type, 
             CONCAT('KES ', amount, ' advance ', status) as message, 
             submittedBy as user, 
             submittedAt as time 
      FROM staff_advances 
      ORDER BY submittedAt DESC LIMIT 3
    `);

    const [clients] = await dbPool.query(`
      SELECT 'client' as type, 
             CONCAT('New client "', company_name, '" registered') as message, 
             'System' as user, 
             created_at as time 
      FROM clients 
      ORDER BY created_at DESC LIMIT 3
    `);

    const combined = [...advances, ...clients]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 6);

    res.json(combined);
  } catch (err) {
    console.error('Recent activity error:', err);
    res.status(500).json([]);
  }
});

app.get('/api/clients/recent', authenticate, async (req, res) => {
  try {
    const [clients] = await dbPool.query(`
      SELECT id, company_name, email, status 
      FROM clients 
      ORDER BY created_at DESC LIMIT 5
    `);
    res.json(clients);
  } catch (err) {
    console.error('Recent clients error:', err);
    res.status(500).json([]);
  }
});

app.get('/api/advance-window-logs', authenticate, async (req, res) => {
  try {
    const [logs] = await dbPool.query(`
      SELECT action, performed_by, performed_at 
      FROM advance_window_logs 
      ORDER BY performed_at DESC LIMIT 10
    `);
    res.json(logs);
  } catch (err) {
    console.error('Advance window logs error:', err);
    res.status(500).json([]);
  }
});

app.get('/api/roles/distribution', authenticate, async (req, res) => {
  try {
    const [result] = await dbPool.query(`
      SELECT r.role_name as name, COUNT(u.user_id) as value
      FROM roles r
      LEFT JOIN users u ON u.role_id = r.role_id
      GROUP BY r.role_id, r.role_name
      ORDER BY value DESC
    `);

    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
    const formatted = result.map((item, index) => ({
      name: item.name,
      value: parseInt(item.value),
      color: colors[index % colors.length]
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Role distribution error:', err);
    res.status(500).json([]);
  }
});

// ==================== OTHER ROUTES ====================
const incidentRoutes = require('./route/incidentRoutes');
app.use('/api/incidents', incidentRoutes);

const hrRoutes = require('./route/hr');
app.use('/api/hr', hrRoutes);

// ==================== 404 HANDLER ====================
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route ${req.method} ${req.originalUrl} not found` 
  });
});

// ==================== START SERVER ====================
const PORT = 5001;

(async () => {
  try {
    await initializeDatabase();
    app.set('dbPool', dbPool);

    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`🔌 Socket.IO ready`);
      console.log(`📊 Available APIs:`);
      console.log(`   GET  /api/settings`);
      console.log(`   PUT  /api/settings`);
      console.log(`   PUT  /api/profile`);
      console.log(`   GET  /api/dashboard/stats`);
      console.log(`   GET  /api/dashboard/recent-activity`);
    });
  } catch (err) {
    console.error('Server startup failed:', err);
    process.exit(1);
  }
})();