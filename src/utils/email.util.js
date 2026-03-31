// src/utils/email.util.js
// Replace or update your existing email.util.js with this

const nodemailer = require("nodemailer");
const logger = require("../config/logger.config");

const createTransporter = () => {
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST   || "smtp.gmail.com",
    port:   Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true", // true for 465, false for others
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();

    const info = await transporter.sendMail({
      from: `"${process.env.APP_NAME || "School ERP"}" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text: text || html?.replace(/<[^>]*>/g, ""), // plain text fallback
    });

    logger.info(`📧 Email sent: ${info.messageId} → ${to}`);
    return info;
  } catch (err) {
    logger.error(`❌ Email failed to ${to}: ${err.message}`);
    throw new Error(`Failed to send email: ${err.message}`);
  }
};

module.exports = { sendEmail };