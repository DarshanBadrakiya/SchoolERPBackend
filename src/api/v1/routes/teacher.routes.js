const express = require("express");
const router = express.Router();

const teacherController = require("../controllers/teacher.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const { createTeacherSchema, updateTeacherSchema } = require("../validations/teacher.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const STAFF_ROLES = ["super_admin", "admin", "teacher"];

// ── Teacher's own profile ─────────────────────────────────
router.get("/me",
  protect,
  authorizeRoles("teacher"),
  teacherController.getMyProfile
);

// ── Admin routes ──────────────────────────────────────────
router.post("/",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("teacher:create"),
  validate(createTeacherSchema),
  teacherController.createTeacher
);

router.get("/",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("teacher:read"),
  teacherController.getAllTeachers
);

router.get("/:id",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("teacher:read"),
  teacherController.getTeacherById
);

router.get("/:id/classes",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("teacher:read"),
  teacherController.getAssignedClasses
);

router.put("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("teacher:update"),
  validate(updateTeacherSchema),
  teacherController.updateTeacher
);

router.delete("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("teacher:delete"),
  teacherController.deleteTeacher
);

module.exports = router;