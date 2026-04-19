// test-db.js  (Recommended version for Railway)

require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,     // Convert to number
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 15000,
      timezone: 'Z',
      
      // Optional but recommended for better stability
      enableKeepAlive: true,
      // charset: 'utf8mb4'   // Uncomment if you have special characters
    });

    const [rows] = await pool.query('SELECT 1 + 1 AS result');
    console.log('✅ DB connection SUCCESS! Result:', rows[0].result);

    const [users] = await pool.query('SHOW TABLES LIKE "users"');
    console.log('Users table exists?', users.length > 0 ? 'Yes' : 'No');

    // Optional: Close pool after test
    await pool.end();
    console.log('✅ Pool closed successfully');

  } catch (err) {
    console.error('❌ DB connection FAILED:', err.message);
    if (err.code) console.error('Error Code:', err.code);
  }
})();