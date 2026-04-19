const mysql = require('mysql2/promise');   // Use promise version for async/await

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'Vq3x5p@2022.',     // ← Put your real password
    database: 'autoguard_pro_db',
    waitForConnections: true,
    connectionLimit: 10,           // Max 10 simultaneous connections
    queueLimit: 0,
    enableKeepAlive: true
});

module.exports = pool;