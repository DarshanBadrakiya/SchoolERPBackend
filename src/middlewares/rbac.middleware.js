const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const logger = require("../config/logger.config");

// ── Guard by ROLE ─────────────────────────────────────────
// Usage: router.get("/", protect, authorizeRoles("admin", "teacher"), handler)
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new ApiError(401, "Not authenticated.");
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(
        `🚫 Role denied: ${req.user.email} [${req.user.role}] tried to access [${req.method}] ${req.originalUrl}`
      );
      throw new ApiError(
        403,
        `Role '${req.user.role}' is not allowed to access this resource.`
      );
    }

    next();
  };
};

// ── Guard by PERMISSION ───────────────────────────────────
// Usage: router.post("/", protect, authorizePermission("student:create"), handler)
const authorizePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new ApiError(401, "Not authenticated.");
    }

    if (!req.user.can(permission)) {
      logger.warn(
        `🚫 Permission denied: ${req.user.email} [${req.user.role}] missing '${permission}'`
      );
      throw new ApiError(
        403,
        `You don't have permission to perform this action.`
      );
    }

    next();
  };
};

module.exports = { authorizeRoles, authorizePermission };