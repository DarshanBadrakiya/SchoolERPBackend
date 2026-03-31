// src/api/v1/routes/user.routes.js
const express    = require("express");
const router     = express.Router();
const { protect, authorizeRoles } = require("../middlewares/auth.middleware");
const userController = require("../controllers/user.controller");

const ADMIN_ROLES = ["super_admin", "admin"];

// All user management routes — admin only
router.use(protect, authorizeRoles(...ADMIN_ROLES));

router.get("/",          userController.getAllUsers);
router.post("/",         userController.createUser);
router.get("/:id",       userController.getUserById);
router.put("/:id",       userController.updateUser);
router.patch("/:id/suspend", userController.suspendUser);
router.post("/:id/reset-password", userController.resetUserPassword);
router.delete("/:id",    userController.deleteUser);

module.exports = router;


// ─────────────────────────────────────────────────────────────────
// ADD THESE ROUTES to src/api/v1/routes/auth.routes.js
// (add before module.exports)
// ─────────────────────────────────────────────────────────────────

// router.post("/forgot-password", authController.forgotPassword);
// router.post("/reset-password/:token", authController.resetPassword);


// ─────────────────────────────────────────────────────────────────
// ADD TO src/api/v1/routes/index.js (master router)
// ─────────────────────────────────────────────────────────────────

// const userRoutes = require("./user.routes");
// router.use("/users", userRoutes);