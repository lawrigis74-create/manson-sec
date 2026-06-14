// utils/otpService.js
const pool = require('../config/db'); // Points cleanly to your db.js
const axios = require('axios');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

/**
 * Generates, records, and delivers a 6-digit OTP code
 */
const generateAndSendOTP = async ({ staff_id, method, purpose = 'registration', destination, req }) => {
    // 1. Generate a random 6-digit string
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // 2. Set expiration time (5 Minutes)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // 3. Extract metadata
    const ipAddress = req ? req.ip || req.connection.remoteAddress : null;
    const userAgent = req ? req.headers['user-agent'] : null;

    // 4. Insert into your MySQL table using your exact column fields
    const query = `
        INSERT INTO otps 
        (staff_id, otp_code, method, purpose, expires_at, used, ip_address, user_agent) 
        VALUES (?, ?, ?, ?, ?, 0, ?, ?)
    `;
    
    await pool.query(query, [staff_id, otpCode, method, purpose, expiresAt, ipAddress, userAgent]);

    // 5. Delivery routing logic
    if (method === 'email') {
        const mailOptions = {
            from: `"AutoGuard Pro" <${process.env.EMAIL_USER}>`,
            to: destination,
            subject: `AutoGuard Pro Verification Code - ${purpose.toUpperCase()}`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 5px;">
                    <h2 style="color: #2c3e50;">Security Verification</h2>
                    <p>Your one-time password (OTP) for <strong>${purpose}</strong> is:</p>
                    <div style="font-size: 26px; font-weight: bold; letter-spacing: 5px; padding: 12px; background: #f8f9fa; text-align: center; margin: 20px 0; color: #e67e22; border: 1px dashed #ccc;">
                        ${otpCode}
                    </div>
                    <p style="color: #777; font-size: 11px;">This code expires in 5 minutes. If you did not make this request, ignore this message.</p>
                </div>
            `
        };
        await transporter.sendMail(mailOptions);
        return { success: true };

    } else if (method === 'phone') {
        const endpoint = 'https://api.africastalking.com/version1/messaging/bulk';
        const payload = {
            username: process.env.AT_USERNAME,
            message: `Your AutoGuard verification code is: ${otpCode}. Valid for 5 minutes.`,
            senderId: process.env.AT_SENDER_ID || 'AFRICASTKNG',
            phoneNumbers: [destination]
        };

        const response = await axios.post(endpoint, payload, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'apiKey': process.env.AT_API_KEY
            }
        });

        const recipientStatus = response.data.SMSMessageData.Recipients[0];
        if (recipientStatus.statusCode !== 101) {
            throw new Error(`SMS Gateway rejected delivery: ${recipientStatus.status}`);
        }

        return { success: true };
    } else {
        throw new Error(`Method '${method}' is unsupported.`);
    }
};

/**
 * Validates the OTP against your MySQL records
 */
const verifyOTP = async (staff_id, otpCode, purpose) => {
    const query = `
        SELECT * FROM otps 
        WHERE staff_id = ? AND otp_code = ? AND purpose = ? AND used = 0 AND expires_at > NOW()
        ORDER BY created_at DESC LIMIT 1
    `;
    
    const [rows] = await pool.query(query, [staff_id, otpCode, purpose]);

    if (rows.length === 0) {
        return { valid: false, message: 'Invalid or expired code.' };
    }

    const otpRecord = rows[0];

    // Instantly invalidate token to prevent replay hacks
    await pool.query('UPDATE otps SET used = 1 WHERE otp_id = ?', [otpRecord.otp_id]);

    return { valid: true };
};

module.exports = { generateAndSendOTP, verifyOTP };