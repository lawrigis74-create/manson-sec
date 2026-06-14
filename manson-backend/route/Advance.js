// routes/advances.js - WITH EMAIL NOTIFICATIONS ON APPROVE/REJECT
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { sendAdvanceStatusEmail } = require('../config/emailConfig');

// In-memory advance window state
let advanceWindow = {
  isOpen: false,
  initiatedAt: null,
  initiatedBy: null,
  month: null,
  year: null,
  monthName: null
};

// ==================== GET ALL ADVANCES ====================
router.get('/', authenticate, async (req, res) => {
  try {
    const dbPool = req.app.get('dbPool');
    const { month, year } = req.query;

    let query = 'SELECT * FROM advances';
    const params = [];

    if (month && year) {
      query += ' WHERE advance_month = ? AND advance_year = ?';
      params.push(parseInt(month), parseInt(year));
    }

    query += ' ORDER BY submittedAt DESC';

    const [advances] = await dbPool.query(query, params);
    res.json(advances);
  } catch (error) {
    console.error('Error fetching advances:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch advances' });
  }
});

// ==================== CHECK IF USER HAS APPLIED ====================
router.get('/user/:staff_id', authenticate, async (req, res) => {
  try {
    const { staff_id } = req.params;
    const dbPool = req.app.get('dbPool');

    const [result] = await dbPool.query(
      `SELECT COUNT(*) as count FROM advances WHERE staff_id = ? AND status != 'rejected'`,
      [staff_id]
    );

    res.json({ success: true, hasApplied: result[0].count > 0 });
  } catch (error) {
    console.error('Error checking user application:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ==================== GET WINDOW STATUS ====================
router.get('/window-status', (req, res) => {
  res.json({ success: true, window: advanceWindow });
});

// ==================== INITIATE ADVANCE WINDOW ====================
router.post('/initiate-window', authenticate, async (req, res) => {
  try {
    const { month, year, initiatedBy } = req.body;

    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'Month and Year are required' });
    }

    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });

    advanceWindow = {
      isOpen: true,
      initiatedAt: new Date(),
      initiatedBy: initiatedBy || 'HR',
      month: parseInt(month),
      year: parseInt(year),
      monthName
    };

    const io = req.app.get('io');
    io.emit('advance-window-initiated', {
      initiationDate: advanceWindow.initiatedAt.toISOString(),
      month: advanceWindow.month,
      year: advanceWindow.year,
      monthName: advanceWindow.monthName,
      initiatedBy: advanceWindow.initiatedBy
    });

    res.json({
      success: true,
      message: `Advance window initiated for ${monthName} ${year}`,
      data: advanceWindow
    });
  } catch (error) {
    console.error('Error initiating window:', error);
    res.status(500).json({ success: false, message: 'Failed to initiate window' });
  }
});

// ==================== SUBMIT ADVANCE ====================
router.post('/', authenticate, async (req, res) => {
  try {
    const dbPool = req.app.get('dbPool');
    const {
      staff_id, staffID, paymentMethod, phone, bankName, accountNumber,
      amount, siteID = 'SITE-001', submittedBy,
      advance_month, advance_year
    } = req.body;

    // Validate required fields
    if (!staff_id || !amount || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'Staff ID, amount and payment method are required' });
    }
    if (paymentMethod === 'mpesa' && !phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required for M-Pesa' });
    }
    if (paymentMethod === 'bank' && (!bankName || !accountNumber)) {
      return res.status(400).json({ success: false, message: 'Bank name and account number are required for bank transfer' });
    }

    if (!advanceWindow.isOpen) {
      return res.status(403).json({
        success: false,
        message: 'Advance window is currently closed. Please wait for HR to open it.'
      });
    }

    // Resolve values — null out fields that don't apply to the payment method
    const resolvedPhone       = paymentMethod === 'mpesa' ? phone        : null;
    const resolvedBankName    = paymentMethod === 'bank'  ? bankName     : null;
    const resolvedAccNumber   = paymentMethod === 'bank'  ? accountNumber: null;

    // Column list: 12 columns → exactly 12 values below
    await dbPool.query(`
      INSERT INTO advances (
        staff_id, staffID, paymentMethod, phone, bankName, accountNumber,
        amount, siteID, submittedBy, advance_month, advance_year, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      ON DUPLICATE KEY UPDATE
        paymentMethod  = VALUES(paymentMethod),
        phone          = VALUES(phone),
        bankName       = VALUES(bankName),
        accountNumber  = VALUES(accountNumber),
        amount         = VALUES(amount),
        siteID         = VALUES(siteID),
        submittedBy    = VALUES(submittedBy),
        advance_month  = VALUES(advance_month),
        advance_year   = VALUES(advance_year),
        status         = 'pending',
        submittedAt    = CURRENT_TIMESTAMP
    `, [
      staff_id,                               // 1  staff_id
      staffID || staff_id,                    // 2  staffID
      paymentMethod,                          // 3  paymentMethod
      resolvedPhone,                          // 4  phone
      resolvedBankName,                       // 5  bankName
      resolvedAccNumber,                      // 6  accountNumber
      amount,                                 // 7  amount
      siteID,                                 // 8  siteID
      submittedBy,                            // 9  submittedBy
      advance_month || advanceWindow.month,   // 10 advance_month
      advance_year  || advanceWindow.year,    // 11 advance_year
                                              // 12 status → hardcoded 'pending' in SQL
    ]);

    const newAdvance = {
      staff_id,
      staffID: staffID || staff_id,
      paymentMethod,
      phone:         resolvedPhone,
      bankName:      resolvedBankName,
      accountNumber: resolvedAccNumber,
      amount,
      siteID,
      advance_month: advance_month || advanceWindow.month,
      advance_year:  advance_year  || advanceWindow.year,
      status: 'pending',
      submittedAt: new Date(),
      submittedBy
    };

    req.app.get('io').emit('new-advance-application', newAdvance);

    res.json({ success: true, message: 'Advance request submitted successfully', data: newAdvance });
  } catch (error) {
    console.error('Error submitting advance:', error);
    res.status(500).json({ success: false, message: 'Failed to submit advance request' });
  }
});

// ==================== APPROVE ADVANCE ====================
router.put('/:staff_id/approve', authenticate, async (req, res) => {
  try {
    const { staff_id } = req.params;
    const { approvedBy, signature } = req.body;
    const dbPool = req.app.get('dbPool');

    await dbPool.query(`
      UPDATE advances
      SET status = 'approved', approvedBy = ?, approvedAt = NOW(), signature = ?
      WHERE staff_id = ?
    `, [approvedBy, signature, staff_id]);

    const [advanceRows] = await dbPool.query(
      'SELECT amount, staffID FROM advances WHERE staff_id = ?',
      [staff_id]
    );

    const [userRows] = await dbPool.query(
      'SELECT email FROM users WHERE staff_id = ?',
      [staff_id]
    );

    if (userRows.length > 0 && userRows[0].email && advanceRows.length > 0) {
      const { amount, staffID } = advanceRows[0];
      const emailSent = await sendAdvanceStatusEmail(
        userRows[0].email, staffID, amount, 'approved'
      );
      if (emailSent) console.log(`📧 Approval email sent for staff_id: ${staff_id}`);
    }

    req.app.get('io').emit('advance-approved', { staff_id });
    res.json({ success: true, message: 'Advance approved successfully' });
  } catch (error) {
    console.error('Error approving advance:', error);
    res.status(500).json({ success: false, message: 'Failed to approve advance' });
  }
});

// ==================== REJECT ADVANCE ====================
router.put('/:staff_id/reject', authenticate, async (req, res) => {
  try {
    const { staff_id } = req.params;
    const { rejectedBy, reason } = req.body;
    const dbPool = req.app.get('dbPool');

    await dbPool.query(`
      UPDATE advances
      SET status = 'rejected', rejectedBy = ?, rejectionReason = ?, rejectedAt = NOW()
      WHERE staff_id = ?
    `, [rejectedBy, reason, staff_id]);

    const [advanceRows] = await dbPool.query(
      'SELECT amount, staffID FROM advances WHERE staff_id = ?',
      [staff_id]
    );

    const [userRows] = await dbPool.query(
      'SELECT email FROM users WHERE staff_id = ?',
      [staff_id]
    );

    if (userRows.length > 0 && userRows[0].email && advanceRows.length > 0) {
      const { amount, staffID } = advanceRows[0];
      const emailSent = await sendAdvanceStatusEmail(
        userRows[0].email, staffID, amount, 'rejected', reason
      );
      if (emailSent) console.log(`📧 Rejection email sent for staff_id: ${staff_id}`);
    }

    req.app.get('io').emit('advance-rejected', { staff_id });
    res.json({ success: true, message: 'Advance rejected successfully' });
  } catch (error) {
    console.error('Error rejecting advance:', error);
    res.status(500).json({ success: false, message: 'Failed to reject advance' });
  }
});

// ==================== CLOSE WINDOW ====================
router.post('/close-window', authenticate, async (req, res) => {
  try {
    advanceWindow = {
      isOpen: false,
      initiatedAt: null,
      initiatedBy: null,
      month: null,
      year: null,
      monthName: null
    };

    req.app.get('io').emit('advance-window-closed');
    res.json({ success: true, message: 'Advance window closed successfully' });
  } catch (error) {
    console.error('Error closing window:', error);
    res.status(500).json({ success: false, message: 'Failed to close window' });
  }
});

module.exports = router;
