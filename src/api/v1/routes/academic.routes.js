const express = require("express");
const router = express.Router();

const academicController = require("../controllers/academic.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const {
  createAcademicYearSchema, updateAcademicYearSchema, addHolidaySchema,
  createClassSchema, updateClassSchema, addSectionSchema,
  createSubjectSchema, updateSubjectSchema,
} = require("../validations/academic.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const ALL_ROLES = ["super_admin", "admin", "teacher", "student", "parent"];

// ════════════════════════════════════════════════════════════
// ACADEMIC YEAR ROUTES
// ════════════════════════════════════════════════════════════
router.get("/years/active",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getActiveAcademicYear
);

router.post("/years",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:create"),
  validate(createAcademicYearSchema),
  academicController.createAcademicYear
);

router.get("/years",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getAllAcademicYears
);

router.get("/years/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getAcademicYearById
);

router.put("/years/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  validate(updateAcademicYearSchema),
  academicController.updateAcademicYear
);

router.patch("/years/:id/activate",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.setActiveAcademicYear
);

router.post("/years/:id/holidays",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  validate(addHolidaySchema),
  academicController.addHoliday
);

router.delete("/years/:id/holidays/:holidayId",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.removeHoliday
);

router.delete("/years/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.deleteAcademicYear
);

// ════════════════════════════════════════════════════════════
// CLASS ROUTES
// ════════════════════════════════════════════════════════════
router.post("/classes",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:create"),
  validate(createClassSchema),
  academicController.createClass
);

router.get("/classes",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getAllClasses
);

router.get("/classes/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getClassById
);

router.put("/classes/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  validate(updateClassSchema),
  academicController.updateClass
);

router.post("/classes/:id/sections",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  validate(addSectionSchema),
  academicController.addSection
);

router.delete("/classes/:id/sections/:sectionId",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.removeSection
);

router.delete("/classes/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.deleteClass
);

// ════════════════════════════════════════════════════════════
// SUBJECT ROUTES
// ════════════════════════════════════════════════════════════
router.post("/subjects",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:create"),
  validate(createSubjectSchema),
  academicController.createSubject
);

router.get("/subjects",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getAllSubjects
);

router.get("/subjects/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("academic:read"),
  academicController.getSubjectById
);

router.put("/subjects/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  validate(updateSubjectSchema),
  academicController.updateSubject
);

router.post("/subjects/:id/teachers",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.assignTeacherToSubject
);

router.delete("/subjects/:id/teachers/:teacherId",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.removeTeacherFromSubject
);

router.delete("/subjects/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("academic:update"),
  academicController.deleteSubject
);

module.exports = router;