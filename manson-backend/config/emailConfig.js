// config/emailConfig.js
const nodemailer = require('nodemailer');

// Explicit TLS/STARTTLS configuration targeting Port 587 securely
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // Must be false for port 587; it will upgrade via STARTTLS
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD
  },
  tls: {
    // Crucial: Prevents local machine antivirus engines or router firewalls from breaking the connection handshake
    rejectUnauthorized: false,
    ciphers: 'SSLv3'
  }
});

// Test email configuration on startup
const verifyEmailConfig = async () => {
  try {
    console.log("📧 Email Config Check:");
    console.log("EMAIL_USER     :", process.env.EMAIL_USER ? "✅ Present" : "❌ MISSING");
    console.log("EMAIL_PASS     :", (process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD) ? "✅ Present" : "❌ MISSING");

    if (!process.env.EMAIL_USER || !(process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD)) {
      console.error("❌ Email credentials are missing! Email sending will fail.");
      return;
    }

    await transporter.verify();
    console.log("✅ Email server is ready to send messages");
  } catch (error) {
    console.error("❌ Email configuration error:", error.message);
    console.warn("⚠️  Emails will not be sent until configuration is fixed.");
  }
};

verifyEmailConfig();

// ==================== WELCOME EMAIL ====================
const sendWelcomeEmail = async (email, firstName, surname) => {
  const mailOptions = {
    from: `"Manson System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: '🎉 Welcome! Your Account Has Been Created',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
        <h2 style="color: #166534;">Welcome ${firstName} ${surname}!</h2>
        <p>Your account has been successfully created.</p>
        <div style="background-color: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Your account is currently under review by HR.</strong></p>
          <p>You will receive another email notification once your account is approved and activated.</p>
        </div>
        <p>Thank you for joining us!</p>
        <p style="margin-top: 30px; color: #555;">Best regards,<br><strong>The Manson Team</strong></p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Welcome email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send welcome email to ${email}:`, error.message);
    return false;
  }
};

// ==================== LEAVE STATUS EMAIL ====================
const sendLeaveStatusEmail = async (email, staffId, leaveType, decision) => {
  const isApproved = decision.toLowerCase() === 'approved';

  const mailOptions = {
    from: `"Manson System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Leave Request Update: [${decision.toUpperCase()}] - ${staffId}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; background-color: #f8fafc; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0;">
        <h2 style="color: ${isApproved ? '#166534' : '#b91c1c'}; margin-bottom: 4px;">LEAVE APPLICATION UPDATE</h2>
        <p style="font-size: 14px; color: #64748b; margin-top: 0;">Automated System Notification</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p>Hello,</p>
        <p>Your leave application has been reviewed by management.</p>
        <div style="background-color: #ffffff; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #64748b; width: 40%;">Staff Reference:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${staffId}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Leave Category:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${leaveType}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Decision:</td>
              <td style="padding: 6px 0;">
                <span style="background-color: ${isApproved ? '#d1fae5' : '#fee2e2'}; color: ${isApproved ? '#065f46' : '#991b1b'}; padding: 4px 10px; border-radius: 6px; font-weight: bold; font-size: 13px; text-transform: uppercase;">
                  ${decision}
                </span>
              </td>
            </tr>
          </table>
        </div>
        <p style="margin-top: 30px; color: #555;">Best regards,<br><strong>The Manson Team</strong></p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #94a3b8; text-align: center;">This is a system-generated alert. Please do not reply directly to this email.</p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Leave status email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send leave status email to ${email}:`, error.message);
    return false;
  }
};

// ==================== ADVANCE STATUS EMAIL ====================
const sendAdvanceStatusEmail = async (email, staffId, amount, decision, reason = null) => {
  const isApproved = decision.toLowerCase() === 'approved';

  const mailOptions = {
    from: `"Manson System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Advance Request ${decision.toUpperCase()} - ${staffId}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; background-color: #f8fafc; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0;">
        <div style="border-bottom: 4px solid ${isApproved ? '#166534' : '#b91c1c'}; padding-bottom: 16px; margin-bottom: 20px;">
          <h2 style="color: ${isApproved ? '#166534' : '#b91c1c'}; margin: 0 0 4px 0;">
            ${isApproved ? '✅' : '❌'} ADVANCE REQUEST ${decision.toUpperCase()}
          </h2>
          <p style="font-size: 13px; color: #64748b; margin: 0;">Automated System Notification — Manson Security</p>
        </div>

        <p style="font-size: 15px; line-height: 1.6;">Hello,</p>
        <p style="font-size: 15px; line-height: 1.6;">
          Your advance request has been reviewed by the Director. Please find the details below:
        </p>

        <div style="background-color: #ffffff; padding: 20px; border-radius: 10px; border: 1px solid #e2e8f0; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #64748b; width: 40%; font-size: 14px;">Staff ID:</td>
              <td style="padding: 8px 0; font-weight: bold; color: #0f172a; font-size: 14px;">${staffId}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Amount Requested:</td>
              <td style="padding: 8px 0; font-weight: bold; color: #0f172a; font-size: 14px;">
                KES ${parseFloat(amount).toLocaleString()}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Decision:</td>
              <td style="padding: 8px 0;">
                <span style="
                  display: inline-block;
                  background-color: ${isApproved ? '#d1fae5' : '#fee2e2'};
                  color: ${isApproved ? '#065f46' : '#991b1b'};
                  padding: 4px 14px;
                  border-radius: 20px;
                  font-weight: bold;
                  font-size: 13px;
                  text-transform: uppercase;
                  letter-spacing: 0.5px;
                ">
                  ${decision}
                </span>
              </td>
            </tr>
            ${reason ? `
            <tr>
              <td style="padding: 8px 0; color: #64748b; font-size: 14px; vertical-align: top;">Reason:</td>
              <td style="padding: 8px 0; color: #b91c1c; font-size: 14px;">${reason}</td>
            </tr>` : ''}
          </table>
        </div>

        ${isApproved
          ? `<div style="background-color: #f0fdf4; border-left: 4px solid #166534; padding: 12px 16px; border-radius: 6px; margin: 16px 0;">
               <p style="margin: 0; color: #166534; font-size: 14px;">
                 Your advance will be processed in the next payroll cycle. Please contact HR if you have any questions.
               </p>
             </div>`
          : `<div style="background-color: #fef2f2; border-left: 4px solid #b91c1c; padding: 12px 16px; border-radius: 6px; margin: 16px 0;">
               <p style="margin: 0; color: #991b1b; font-size: 14px;">
                 If you believe this decision was made in error, please reach out to HR for further clarification.
               </p>
             </div>`
        }

        <p style="margin-top: 30px; color: #555; font-size: 14px;">
          Best regards,<br>
          <strong>The Manson Team</strong>
        </p>

        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #94a3b8; text-align: center;">
          This is a system-generated alert. Please do not reply directly to this email.
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Advance status email sent to ${email} — decision: ${decision}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send advance status email to ${email}:`, error.message);
    return false;
  }
};

// ==================== PASSWORD RESET EMAIL ====================
const sendPasswordResetEmail = async (email, firstName, surname, staffId, newPassword) => {
  const mailOptions = {
    from: `"Manson System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: '🔐 Your Password Has Been Reset — Manson Security',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b;
                  background-color: #f8fafc; border-radius: 12px; max-width: 600px;
                  margin: 0 auto; border: 1px solid #e2e8f0;">

        <div style="border-bottom: 4px solid #166534; padding-bottom: 16px; margin-bottom: 20px;">
          <h2 style="color: #166534; margin: 0 0 4px 0;">🔐 Password Reset Notification</h2>
          <p style="font-size: 13px; color: #64748b; margin: 0;">
            Automated System Notification — Manson Security
          </p>
        </div>

        <p style="font-size: 15px;">Hello <strong>${firstName} ${surname}</strong>,</p>
        <p style="font-size: 15px; line-height: 1.6;">
          An administrator has reset your account password. Here are your new login credentials:
        </p>

        <div style="background-color: #ffffff; padding: 20px; border-radius: 10px;
                    border: 1px solid #e2e8f0; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #64748b; width: 40%; font-size: 14px;">Staff ID:</td>
              <td style="padding: 8px 0; font-weight: bold; color: #0f172a;
                       font-family: monospace; font-size: 14px;">${staffId}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b; font-size: 14px;">New Password:</td>
              <td style="padding: 8px 0;">
                <span style="background-color: #f0fdf4; border: 1px solid #bbf7d0;
                             padding: 6px 14px; border-radius: 8px; font-family: monospace;
                             font-size: 15px; font-weight: bold; color: #166534;
                             letter-spacing: 1px;">
                  ${newPassword}
                </span>
              </td>
            </tr>
          </table>
        </div>

        <div style="background-color: #fefce8; border-left: 4px solid #ca8a04;
                    padding: 12px 16px; border-radius: 6px; margin: 16px 0;">
          <p style="margin: 0; color: #854d0e; font-size: 14px;">
            ⚠️ For your security, please log in and change this password immediately.
          </p>
        </div>

        <p style="margin-top: 30px; color: #555; font-size: 14px;">
          Best regards,<br><strong>The Manson Team</strong>
        </p>

        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #94a3b8; text-align: center;">
          This is a system-generated alert. Do not reply to this email.
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Password reset email sent to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send password reset email to ${email}:`, error.message);
    return false;
  }
};

module.exports = {
  transporter,
  sendWelcomeEmail,
  sendLeaveStatusEmail,
  sendAdvanceStatusEmail,
  sendPasswordResetEmail,
};