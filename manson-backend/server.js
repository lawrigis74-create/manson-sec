// server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const nodemailer = require('nodemailer');

dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.IO
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

app.set('io', io);

// Middleware
app.use(cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// ====================== EMAIL CONFIGURATION ======================
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD
    }
  });
};

// Test Email Configuration on Startup
const testEmailConfig = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('✅ Email server is ready to send messages');
    
    // Make sendEmail function available globally
    app.set('sendEmail', async (mailOptions) => {
      const transporter = createTransporter();
      return transporter.sendMail({
        from: `"Manson Security Services" <${process.env.EMAIL_USER}>`,
        ...mailOptions
      });
    });
  } catch (err) {
    console.error('❌ Email configuration failed:', err.message);
  }
};

// ====================== DATABASE ======================
const dbPool = require('./config/db');

// ====================== ROUTES ======================
const obRoutes = require('./route/obRoute');
app.use('/api/ob', obRoutes);

const allRoutes = require('./route');
app.use('/api', allRoutes);

// Dashboard Route
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const [clients] = await dbPool.query('SELECT COUNT(*) as total FROM clients');
    const [staff] = await dbPool.query('SELECT COUNT(*) as total FROM users');
    
    res.json({
      totalClients: clients[0].total,
      totalStaff: staff[0].total,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard stats' });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route not found: ${req.method} ${req.originalUrl}` 
  });
});

// Start Server
const PORT = process.env.PORT || 5001;

(async () => {
  try {
    await dbPool.query('SELECT 1');
    console.log('✅ Database connected successfully with utf8mb4');
    
    app.set('dbPool', dbPool);
    
    await testEmailConfig(); // Initialize email

    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Startup failed:', err.message);
    process.exit(1);
  }
})();