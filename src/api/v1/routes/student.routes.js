// ADD TO: src/api/v1/routes/student.routes.js
// Add this line BEFORE router.get("/:id", ...) — "me" must come before ":id"

// router.get("/me", protect, studentController.getMyStudent);

// Full updated student routes file for reference — replace if easier:
const express = require("express");
const router  = express.Router();

const studentController = require("../controllers/student.controller");
const { protect }                             = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate }                = require("../../../middlewares/validate.middleware");

const STAFF_ROLES    = ["super_admin", "admin", "teacher", "accountant"];
const ALL_ROLES      = ["super_admin", "admin", "teacher", "student", "parent", "accountant"];
const ADMIN_ROLES    = ["super_admin", "admin"];

// ── Student's own profile (must be before /:id) ────────────────
router.get("/me",
  protect,
  studentController.getMyStudent          // no permission check — it's your own data
);

// ── Admin / Staff routes ───────────────────────────────────────
router.get("/",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("student:read"),
  studentController.getAllStudents
);

router.post("/",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("student:create"),
  studentController.createStudent
);

router.get("/:id",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("student:read"),
  studentController.getStudentById
);

router.put("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("student:update"),
  studentController.updateStudent
);

router.delete("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("student:delete"),
  studentController.deleteStudent
);

module.exports = router;