const express = require("express");
const router = express.Router();

const examController = require("../controllers/exam.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const {
  createExamSchema,
  updateExamSchema,
  enterResultSchema,
  bulkEnterResultSchema,
} = require("../validations/exam.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const STAFF_ROLES = ["super_admin", "admin", "teacher"];
const ALL_ROLES = ["super_admin", "admin", "teacher", "student", "parent"];

// ── Special routes (before /:id) ──────────────────────────
router.get("/student/:studentId/results",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("exam:read"),
  examController.getStudentAllResults
);

// ── Exam CRUD ─────────────────────────────────────────────
router.post("/",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("exam:create"),
  validate(createExamSchema),
  examController.createExam
);

router.get("/",
  protect,
  authorizeRoles(...ALL_ROLES),     // ← students can now list exams
  authorizePermission("exam:read"),
  examController.getAllExams
);
router.get("/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("exam:read"),
  examController.getExamById
);

router.put("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("exam:update"),
  validate(updateExamSchema),
  examController.updateExam
);

router.delete("/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("exam:update"),
  examController.deleteExam
);

// ── Results ───────────────────────────────────────────────
router.post("/:id/results",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("exam:create"),
  validate(enterResultSchema),
  examController.enterResult
);

router.post("/:id/results/bulk",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("exam:create"),
  validate(bulkEnterResultSchema),
  examController.bulkEnterResults
);

router.get("/:id/results",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("exam:read"),
  examController.getExamResults
);

router.get("/:id/results/summary",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("exam:read"),
  examController.getClassResultSummary
);

router.get("/:id/results/:studentId",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("exam:read"),
  examController.getStudentResult
);

router.patch("/:id/publish",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("exam:update"),
  examController.publishResults
);

module.exports = router;