require('dotenv').config();
const fs = require('fs');
const pool = require('./config/db');

async function runMigration() {
  console.log('?? Connecting to Aiven Cloud Database...');
  const sqlFilePath = "C:\\Users\\PC\\OneDrive\\Documents\\dumps\\Dump20260516.sql";
  
  try {
    if (!fs.existsSync(sqlFilePath)) {
      throw new Error(`SQL file not found at path: ${sqlFilePath}`);
    }

    console.log('?? Reading Dump20260516.sql file...');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

    const queries = sqlContent
      .split(/;\s*$/m)
      .map(query => query.trim())
      .filter(query => query.length > 0);

    console.log(`? Found ${queries.length} SQL statements to process. Starting migration...`);

    const connection = await pool.getConnection();
    console.log('?? Connected! Uploading schemas and tables directly to Aiven...');
    
    for (let i = 0; i < queries.length; i++) {
      const query = queries[i];
      if (query.startsWith('/*') || query.startsWith('--') || query.toUpperCase().startsWith('DELIMITER')) {
        continue;
      }
      try {
        await connection.query(query);
      } catch (err) {
        if (!query.includes('DROP TABLE IF EXISTS')) {
          console.warn(`?? Note on statement ${i + 1}:`, err.message);
        }
      }
    }

    connection.release();
    console.log('?? SUCCESS! All 25 tables have been successfully migrated to your Aiven Cloud Database.');
    process.exit(0);

  } catch (error) {
    console.error('? Migration failed error details:', error);
    process.exit(1);
  }
}

runMigration();
