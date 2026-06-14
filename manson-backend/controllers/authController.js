// controllers/authController.js
const pool = require('../config/db');
const { generateAndSendOTP, verifyOTP } = require('../utils/otpService');
const bcrypt = require('bcrypt');

// Step 1: Handle registration entry and push dynamic OTP
const requestSignup = async (req, res) => {
    const { staff_id, email, phone_number, password, method } = req.body; // method: 'phone' or 'email'

    try {
        // Guard check: user conflicts
        const [existing] = await pool.query('SELECT * FROM users WHERE staff_id = ? OR email = ?', [staff_id, email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'User already exists with this Staff ID or Email.' });
        }

        // Save account state as inactive (is_active = FALSE) until verified
        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (staff_id, email, phone_number, password, is_active) VALUES (?, ?, ?, ?, FALSE)', 
            [staff_id, email, phone_number, hashedPassword]
        );

        // Map delivery destination point dynamically based on chosen method
        const destination = method === 'email' ? email : phone_number;

        await generateAndSendOTP({
            staff_id,
            method,
            purpose: 'registration',
            destination,
            req
        });

        res.status(200).json({ 
            success: true, 
            message: `Verification code successfully dispatched to your ${method}.` 
        });

    } catch (error) {
        console.error('Signup Error pipeline:', error);
        res.status(500).json({ error: 'An unexpected server error occurred during registration.' });
    }
};

// Step 2: Complete the handoff by verifying the code token input
const confirmSignupOtp = async (req, res) => {
    const { staff_id, otp_code } = req.body;

    try {
        const check = await verifyOTP(staff_id, otp_code, 'registration');

        if (!check.valid) {
            return res.status(400).json({ error: check.message });
        }

        // Activate the account profile state
        await pool.query('UPDATE users SET is_active = TRUE WHERE staff_id = ?', [staff_id]);

        res.status(200).json({ 
            success: true, 
            message: 'Verification complete! Account activated successfully.' 
        });

    } catch (error) {
        console.error('Verification handler failure:', error);
        res.status(500).json({ error: 'Server validation loop breakdown.' });
    }
};

module.exports = { requestSignup, confirmSignupOtp };