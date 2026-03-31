const jwt = require("jsonwebtoken");
const User = require("../models/User.model");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const logger = require("../config/logger.config");

const protect = asyncHandler(async (req, res, next) => {
  // ── 1. Get token from header or cookie ───────────────
  let token;

  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    throw new ApiError(401, "Access denied. No token provided.");
  }

  // ── 2. Verify token ───────────────────────────────────
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new ApiError(401, "Token has expired. Please login again.");
    }
    throw new ApiError(401, "Invalid token.");
  }

  // ── 3. Check user still exists & is active ────────────
  const user = await User.findById(decoded._id);

  if (!user) {
    throw new ApiError(401, "User no longer exists.");
  }

  if (user.status !== "active") {
    throw new ApiError(403, `Account is ${user.status}. Contact admin.`);
  }

  // ── 4. Attach user to request ─────────────────────────
  req.user = user;
  logger.debug(`🔐 Authenticated: ${user.email} [${user.role}]`);

  next();
});

module.exports = { protect };