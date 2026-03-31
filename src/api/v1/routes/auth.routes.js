// src/api/v1/routes/auth.routes.js — REPLACE ENTIRELY
const express = require("express");
const router  = express.Router();

const authController = require("../controllers/auth.controller");
const { protect }    = require("../../../middlewares/auth.middleware");
const { validate }   = require("../../../middlewares/validate.middleware");
const {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validations/auth.validation");

// ── Public Routes (no auth needed) ────────────────────────────────
router.post("/register",      validate(registerSchema),     authController.register);
router.post("/login",         validate(loginSchema),         authController.login);
router.post("/refresh-token", validate(refreshTokenSchema),  authController.refreshToken);
router.post("/forgot-password", validate(forgotPasswordSchema), authController.forgotPassword);
router.post("/reset-password/:token", validate(resetPasswordSchema), authController.resetPassword);

// ── Protected Routes (must be logged in) ──────────────────────────
router.post("/logout",         protect, authController.logout);
router.get("/me",              protect, authController.getMe);
router.put("/change-password", protect, validate(changePasswordSchema), authController.changePassword);

module.exports = router;