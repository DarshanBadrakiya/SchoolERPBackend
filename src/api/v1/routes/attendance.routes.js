const express = require("express");
const router = express.Router();

const attendanceController = require("../controllers/attendance.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const {
  markAttendanceSchema,
  updateAttendanceSchema,
} = require("../validations/attendance.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const STAFF_ROLES = ["super_admin", "admin", "teacher"];
const ALL_ROLES = ["super_admin", "admin", "teacher", "student", "parent"];

// ── Special routes (before /:id to avoid conflict) ────────
router.get("/today",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("attendance:read"),
  attendanceController.getTodayAttendance
);

router.get("/student/:studentId/report",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("attendance:read"),
  attendanceController.getStudentAttendanceReport
);

// ── Main CRUD routes ──────────────────────────────────────
router.post("/",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("attendance:create"),
  validate(markAttendanceSchema),
  attendanceController.markAttendance
);

router.get("/",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("attendance:read"),
  attendanceController.getAllAttendance
);

router.get("/:id",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("attendance:read"),
  attendanceController.getAttendanceById
);

router.put("/:id",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("attendance:update"),
  validate(updateAttendanceSchema),
  attendanceController.updateAttendance
);

module.exports = router;