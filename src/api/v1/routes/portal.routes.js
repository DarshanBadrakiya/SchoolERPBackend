const express = require("express");
const router = express.Router();

const portalController = require("../controllers/portal.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles } = require("../../../middlewares/rbac.middleware");

// ════════════════════════════════════════════════════════════
// STUDENT PORTAL ROUTES
// ════════════════════════════════════════════════════════════
router.get("/student/dashboard",
  protect,
  authorizeRoles("student"),
  portalController.getStudentDashboard
);

router.get("/student/attendance",
  protect,
  authorizeRoles("student"),
  portalController.getMyAttendance
);

router.get("/student/timetable",
  protect,
  authorizeRoles("student"),
  portalController.getMyTimetable
);

router.get("/student/fees",
  protect,
  authorizeRoles("student"),
  portalController.getMyFees
);

router.get("/student/results",
  protect,
  authorizeRoles("student"),
  portalController.getMyResults
);

router.get("/student/exams/upcoming",
  protect,
  authorizeRoles("student"),
  portalController.getMyUpcomingExams
);

// ════════════════════════════════════════════════════════════
// PARENT PORTAL ROUTES
// ════════════════════════════════════════════════════════════
router.get("/parent/dashboard",
  protect,
  authorizeRoles("parent"),
  portalController.getParentDashboard
);

router.get("/parent/children",
  protect,
  authorizeRoles("parent"),
  portalController.getMyChildren
);

router.get("/parent/children/:studentId/attendance",
  protect,
  authorizeRoles("parent"),
  portalController.getChildAttendance
);

router.get("/parent/children/:studentId/fees",
  protect,
  authorizeRoles("parent"),
  portalController.getChildFees
);

router.get("/parent/children/:studentId/results",
  protect,
  authorizeRoles("parent"),
  portalController.getChildResults
);

router.get("/parent/children/:studentId/timetable",
  protect,
  authorizeRoles("parent"),
  portalController.getChildTimetable
);

module.exports = router;