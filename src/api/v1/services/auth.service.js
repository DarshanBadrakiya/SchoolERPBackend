const User = require("../../../models/User.model");
const ApiError = require("../../../utils/ApiError");
const { generateTokens, verifyRefreshToken } = require("../../../utils/token.util");
const logger = require("../../../config/logger.config");
const crypto = require("crypto");
const { sendEmail } = require("../../../utils/email.util");

// ── Register ──────────────────────────────────────────────
const register = async (data, createdBy = null) => {
  // 1. Check if email already exists
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new ApiError(409, "User with this email already exists.");
  }

  // 2. Create user (password hashing happens in model pre-save hook)
  const user = await User.create({ ...data, createdBy });

  // 3. Return user without sensitive fields
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshToken;

  logger.info(`✅ New user registered: ${user.email} [${user.role}]`);
  return userObj;
};

// ── Login ─────────────────────────────────────────────────
const login = async (email, password) => {
  // 1. Find user — explicitly select password (it's select:false in model)
  const user = await User.findOne({ email }).select("+password +refreshToken");

  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  // 2. Check account status
  if (user.status !== "active") {
    throw new ApiError(403, `Account is ${user.status}. Contact admin.`);
  }

  // 3. Verify password
  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password.");
  }

  // 4. Generate tokens
  const { accessToken, refreshToken } = generateTokens(user);

  // 5. Save refresh token to DB
  user.refreshToken = refreshToken;
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  // 6. Return safe user object + tokens
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshToken;

  logger.info(`✅ User logged in: ${user.email} [${user.role}]`);
  return { user: userObj, accessToken, refreshToken };
};

// ── Refresh Token ─────────────────────────────────────────
const refreshAccessToken = async (incomingRefreshToken) => {
  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token is required.");
  }

  // 1. Verify refresh token signature
  let decoded;
  try {
    decoded = verifyRefreshToken(incomingRefreshToken);
  } catch (err) {
    throw new ApiError(401, "Invalid or expired refresh token.");
  }

  // 2. Find user and check stored refresh token matches
  const user = await User.findById(decoded._id).select("+refreshToken");
  if (!user || user.refreshToken !== incomingRefreshToken) {
    throw new ApiError(401, "Refresh token mismatch. Please login again.");
  }

  // 3. Generate new tokens (token rotation for security)
  const { accessToken, refreshToken: newRefreshToken } = generateTokens(user);

  // 4. Save new refresh token
  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: false });

  logger.info(`🔄 Tokens refreshed for: ${user.email}`);
  return { accessToken, refreshToken: newRefreshToken };
};

// ── Logout ────────────────────────────────────────────────
const logout = async (userId) => {
  await User.findByIdAndUpdate(userId, { refreshToken: null });
  logger.info(`👋 User logged out: ${userId}`);
};

// ── Change Password ───────────────────────────────────────
const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select("+password");

  if (!user) throw new ApiError(404, "User not found.");

  const isMatch = await user.isPasswordCorrect(currentPassword);
  if (!isMatch) throw new ApiError(400, "Current password is incorrect.");

  user.password = newPassword; // pre-save hook will hash it
  await user.save();

  logger.info(`🔑 Password changed for: ${user.email}`);
};

// ── Get Me ────────────────────────────────────────────────
const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found.");
  return user;
};
const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(404, "No account found with this email address.");
  }

  // Generate raw token (sent to user) + hashed token (stored in DB)
  const resetToken  = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  user.passwordResetToken  = hashedToken;
  user.passwordResetExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 min
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  try {
    await sendEmail({
      to:      user.email,
      subject: "Password Reset — School ERP",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;">
          <h2 style="color:#1d4ed8;">Reset your password</h2>
          <p>Hi ${user.firstName},</p>
          <p>Click below to reset your password. This link expires in <strong>15 minutes</strong>.</p>
          <a href="${resetUrl}" style="display:inline-block;background:#1d4ed8;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;margin:16px 0;">
            Reset Password
          </a>
          <p style="color:#6b7280;font-size:13px;">If you didn't request this, ignore this email.</p>
          <p style="color:#6b7280;font-size:12px;">Link: ${resetUrl}</p>
        </div>
      `,
    });
  } catch (emailErr) {
    // Roll back token if email fails
    user.passwordResetToken  = undefined;
    user.passwordResetExpiry = undefined;
    await user.save({ validateBeforeSave: false });
    throw new ApiError(500, "Failed to send reset email. Please try again.");
  }

  logger.info(`📧 Password reset email sent to: ${email}`);
};

const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    passwordResetToken:  hashedToken,
    passwordResetExpiry: { $gt: new Date() },
  }).select("+password");

  if (!user) {
    throw new ApiError(400, "Reset link is invalid or has expired.");
  }

  user.password            = newPassword; // pre-save hook hashes it
  user.passwordResetToken  = undefined;
  user.passwordResetExpiry = undefined;
  await user.save();

  logger.info(`✅ Password reset for: ${user.email}`);
  return { message: "Password reset successfully. You can now log in." };
};
 

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  changePassword,
  getMe,
  forgotPassword,
  resetPassword
};