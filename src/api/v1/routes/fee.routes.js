const express = require("express");
const router = express.Router();

const feeController = require("../controllers/fee.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const {
  createFeeStructureSchema,
  updateFeeStructureSchema,
  assignFeeSchema,
  collectPaymentSchema,
  applyDiscountSchema,
} = require("../validations/fee.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const FINANCE_ROLES = ["super_admin", "admin", "accountant"];
const ALL_ROLES = ["super_admin", "admin", "accountant", "teacher", "student", "parent"];

// ════════════════════════════════════════════════════════════
// FEE STRUCTURE ROUTES
// ════════════════════════════════════════════════════════════
router.post("/structures",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("fees:create"),
  validate(createFeeStructureSchema),
  feeController.createFeeStructure
);

router.get("/structures",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:read"),
  feeController.getAllFeeStructures
);

router.get("/structures/:id",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:read"),
  feeController.getFeeStructureById
);

router.put("/structures/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("fees:update"),
  validate(updateFeeStructureSchema),
  feeController.updateFeeStructure
);

router.delete("/structures/:id",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("fees:delete"),
  feeController.deleteFeeStructure
);

// ════════════════════════════════════════════════════════════
// FEE PAYMENT ROUTES
// ════════════════════════════════════════════════════════════

// Reports (before /:id)
router.get("/payments/overdue",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:read"),
  feeController.getOverdueFees
);

router.get("/payments/summary",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("fees:read"),
  feeController.getFeeSummaryReport
);

router.get("/payments/student/:studentId",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("fees:read"),
  feeController.getStudentFeeReport
);

// CRUD
router.post("/payments/assign",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:create"),
  validate(assignFeeSchema),
  feeController.assignFee
);

router.get("/payments",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:read"),
  feeController.getAllPayments
);

router.get("/payments/:id",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:read"),
  feeController.getPaymentById
);

router.post("/payments/:id/collect",
  protect,
  authorizeRoles(...FINANCE_ROLES),
  authorizePermission("fees:create"),
  validate(collectPaymentSchema),
  feeController.collectPayment
);

router.post("/payments/:id/discount",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("fees:update"),
  validate(applyDiscountSchema),
  feeController.applyDiscount
);

router.post("/payments/:id/waive",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("fees:update"),
  feeController.waiveFee
);

module.exports = router;