const express = require("express");
const router = express.Router();

const timetableController = require("../controllers/timetable.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const {
  createTimetableSchema,
  updateTimetableSchema,
  updateDaySchema,
} = require("../validations/timetable.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const STAFF_ROLES = ["super_admin", "admin", "teacher"];
const ALL_ROLES = ["super_admin", "admin", "teacher", "student", "parent"];

// ── Special routes (before /:id) ──────────────────────────
router.get("/active",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("timetable:read"),
  timetableController.getActiveTimetable
);

router.get("/today",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("timetable:read"),
  timetableController.getTodaySchedule
);

router.get("/teacher/:teacherId",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("timetable:read"),
  timetableController.getTeacherTimetable
);

// ── Main CRUD routes ──────────────────────────────────────
router.post("/",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("timetable:create"),
  validate(createTimetableSchema),
  timetableController.createTimetable
);

router.get("/",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("timetable:read"),
  timetableController.getAllTimetables
);

router.get("/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("timetable:read"),
  timetableController.getTimetableById
);

router.put("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("timetable:update"),
  validate(updateTimetableSchema),
  timetableController.updateTimetable
);

router.patch("/:id/day",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("timetable:update"),
  validate(updateDaySchema),
  timetableController.updateDaySchedule
);

router.patch("/:id/deactivate",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("timetable:update"),
  timetableController.deactivateTimetable
);

router.delete("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("timetable:update"),
  timetableController.deleteTimetable
);

module.exports = router;