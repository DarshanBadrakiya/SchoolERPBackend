const authService = require("../services/auth.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

const COOKIE_OPTIONS = {
  httpOnly: true,   // not accessible via JS (XSS protection)
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body, req.user?._id || null);

  res.status(201).json(
    new ApiResponse(201, user, "User registered successfully.")
  );
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, accessToken, refreshToken } = await authService.login(email, password);

  // Send refresh token as httpOnly cookie, access token in body
  res
    .status(200)
    .cookie("refreshToken", refreshToken, COOKIE_OPTIONS)
    .cookie("accessToken", accessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 })
    .json(
      new ApiResponse(200, { user, accessToken }, "Logged in successfully.")
    );
});

// POST /api/v1/auth/refresh-token
const refreshToken = asyncHandler(async (req, res) => {
  // Token can come from cookie or request body
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  const { accessToken, refreshToken: newRefreshToken } =
    await authService.refreshAccessToken(incomingToken);

  res
    .status(200)
    .cookie("refreshToken", newRefreshToken, COOKIE_OPTIONS)
    .cookie("accessToken", accessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 })
    .json(
      new ApiResponse(200, { accessToken }, "Token refreshed successfully.")
    );
});

// POST /api/v1/auth/logout
const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user._id);

  res
    .status(200)
    .clearCookie("accessToken")
    .clearCookie("refreshToken")
    .json(new ApiResponse(200, null, "Logged out successfully."));
});

// PUT /api/v1/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user._id, currentPassword, newPassword);

  res
    .status(200)
    .json(new ApiResponse(200, null, "Password changed successfully."));
});

// GET /api/v1/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user._id);

  res
    .status(200)
    .json(new ApiResponse(200, user, "Profile fetched successfully."));
});
const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  // Always return success — don't reveal if email exists
  res.status(200).json(
    new ApiResponse(200, null, "If that email exists, a reset link has been sent.")
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(
    req.params.token,
    req.body.newPassword
  );
  res.status(200).json(new ApiResponse(200, result, "Password reset successfully."));
});

module.exports = { register, login, refreshToken, logout, changePassword, getMe,forgotPassword,resetPassword };