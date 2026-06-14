// routes/siteRoutes.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const db = require('../config/db'); // Imported at top for better scoping

/**
 * GET /api/sites
 * Fetches all active deployment sites for the frontend select dropdowns
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const [sites] = await db.query(`
      SELECT 
        site_id,
        site_name,
        zone,
        county,
        region,
        address,
        status
      FROM sites 
      WHERE status = 'active' 
      ORDER BY site_name ASC
    `);

    res.json(sites);
  } catch (error) {
    console.error('Error fetching sites:', error);
    res.status(500).json({ 
      message: 'Failed to fetch sites',
      error: error.message 
    });
  }
});

/**
 * POST /api/sites
 * Automatically generates a site_id (e.g., SIT_BI121) and registers a new site
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { 
      site_name, zone, county, region, 
      latitude, longitude, address, radius_meters, status 
    } = req.body;

    // Validation matching your database column requirements ('NO' for Null)
    if (!site_name || !county) {
      return res.status(400).json({ 
        message: 'Missing required fields: site_name and county are mandatory.' 
      });
    }

    // 1. Clean up site name string and take the first 2 letters (e.g., "Biashara" -> "BI")
    const cleanedName = site_name.trim().replace(/[^a-zA-Z]/g, ''); 
    const locationPrefix = cleanedName.substring(0, 2).toUpperCase();

    // 2. Count existing records in the table to compute the sequential ID suffix
    const [countResult] = await db.query("SELECT COUNT(*) as total FROM sites");
    const nextIndex = countResult[0].total + 1;
    
    // Starting offset rule matching your structure (e.g., 120 + 1 = 121)
    const sequentialId = 120 + nextIndex; 

    // 3. Formulate the final automated unique custom primary key string
    const generatedSiteId = `SIT_${locationPrefix}${sequentialId}`;

    // 4. Since your schema's 'id' column is missing an auto-increment flag, calculate the next plain number
    const [maxIdResult] = await db.query("SELECT MAX(id) as maxId FROM sites");
    const nextPlainId = (maxIdResult[0].maxId || 0) + 1;

    // 5. Execute insertion query mapping precisely to your table structure
    const sqlInsert = `
      INSERT INTO sites (
        id, site_id, site_name, zone, county, region, 
        latitude, longitude, address, radius_meters, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      nextPlainId,
      generatedSiteId,
      site_name.trim(),
      zone || null,
      county.trim(),
      region || null,
      latitude || null,
      longitude || null,
      address || null,
      radius_meters || 100, // Fallback default to 100 matching your database schema schema rule
      status || 'active'
    ];

    await db.query(sqlInsert, values);

    // Return the newly created site details back to your app
    res.status(201).json({
      success: true,
      message: `Site added successfully with custom identifier ${generatedSiteId}`,
      data: {
        id: nextPlainId,
        site_id: generatedSiteId,
        site_name: site_name.trim()
      }
    });

  } catch (error) {
    console.error('Error creating dynamic site record:', error);
    res.status(500).json({ 
      message: 'Failed to create site with auto-generated ID',
      error: error.message 
    });
  }
});

module.exports = router;