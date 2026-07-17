const nodemailer = require('nodemailer');
const db = require('../db/pool');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.SMTP_HOST) {
    console.warn('[email] SMTP_HOST not set — emails will be logged only, not sent.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
  return transporter;
}

/**
 * Send an email and log the attempt. Never throws — failures are logged
 * to notification_log and to stderr so they don't break the calling request.
 */
async function sendEmail({ to, subject, html, type, userId }) {
  const t = getTransporter();
  try {
    if (t) {
      await t.sendMail({
        from: process.env.EMAIL_FROM || 'Genesis Coaching Institute <no-reply@genesiscoaching.example>',
        to,
        subject,
        html,
      });
    } else {
      console.log(`[email:dry-run] to=${to} subject="${subject}"`);
    }
    await db.query(
      `INSERT INTO notification_log (user_id, email, type, subject, status) VALUES ($1,$2,$3,$4,'sent')`,
      [userId || null, to, type, subject]
    );
  } catch (err) {
    console.error('[email] send failed:', err.message);
    await db.query(
      `INSERT INTO notification_log (user_id, email, type, subject, status, error_message) VALUES ($1,$2,$3,$4,'failed',$5)`,
      [userId || null, to, type, subject, err.message]
    ).catch(() => {});
  }
}

const templates = {
  welcome: (name) => ({
    subject: 'Welcome to Genesis Coaching Institute',
    html: `<p>Hi ${name},</p><p>Welcome to Genesis! Your account is ready — log in to explore courses and start your preparation.</p>`,
  }),
  passwordReset: (resetUrl) => ({
    subject: 'Reset your Genesis password',
    html: `<p>You requested a password reset.</p><p><a href="${resetUrl}">Click here to reset your password</a> (valid for 30 minutes).</p><p>If you didn't request this, you can ignore this email.</p>`,
  }),
  enrollmentConfirmed: (courseTitle) => ({
    subject: `You're enrolled: ${courseTitle}`,
    html: `<p>Your enrollment in <strong>${courseTitle}</strong> is confirmed. You can find study materials and announcements on your dashboard.</p>`,
  }),
  paymentReceived: (courseTitle, amount) => ({
    subject: 'Payment received — Genesis Coaching Institute',
    html: `<p>We've received your payment of ₹${amount} for <strong>${courseTitle}</strong>. Thank you!</p>`,
  }),
  contactReceipt: (name) => ({
    subject: 'We received your message',
    html: `<p>Hi ${name},</p><p>Thanks for reaching out to Genesis — our team will get back to you within 1 business day.</p>`,
  }),
};

module.exports = { sendEmail, templates };
