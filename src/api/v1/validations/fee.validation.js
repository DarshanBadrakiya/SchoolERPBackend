const Joi = require("joi");

// ── Fee Structure ─────────────────────────────────────────
const feeComponentSchema = Joi.object({
  name: Joi.string().trim().required(),
  amount: Joi.number().min(0).required(),
  isOptional: Joi.boolean().default(false),
  description: Joi.string().optional().allow("", null),
});

const createFeeStructureSchema = Joi.object({
  name: Joi.string().trim().required(),
  class: Joi.string().trim().required(),
  academicYear: Joi.string().pattern(/^\d{4}-\d{4}$/).required().messages({
    "string.pattern.base": "Academic year format must be YYYY-YYYY",
  }),
  components: Joi.array().items(feeComponentSchema).min(1).required(),
  frequency: Joi.string()
    .valid("monthly", "quarterly", "half_yearly", "annually", "one_time")
    .default("annually"),
  dueDay: Joi.number().min(1).max(31).default(10),
  lateFinePerDay: Joi.number().min(0).default(0),
});

const updateFeeStructureSchema = Joi.object({
  name: Joi.string().trim().optional(),
  components: Joi.array().items(feeComponentSchema).min(1).optional(),
  frequency: Joi.string()
    .valid("monthly", "quarterly", "half_yearly", "annually", "one_time")
    .optional(),
  dueDay: Joi.number().min(1).max(31).optional(),
  lateFinePerDay: Joi.number().min(0).optional(),
  isActive: Joi.boolean().optional(),
});

// ── Fee Payment ───────────────────────────────────────────
const assignFeeSchema = Joi.object({
  student: Joi.string().hex().length(24).required(),
  feeStructure: Joi.string().hex().length(24).required(),
  academicYear: Joi.string().pattern(/^\d{4}-\d{4}$/).required(),
  dueDate: Joi.date().required(),
  discount: Joi.object({
    amount: Joi.number().min(0).default(0),
    reason: Joi.string().optional().allow("", null),
  }).optional(),
  remarks: Joi.string().optional().allow("", null),
});

const collectPaymentSchema = Joi.object({
  amount: Joi.number().min(1).required().messages({
    "any.required": "Payment amount is required",
    "number.min": "Amount must be greater than 0",
  }),
  paymentMode: Joi.string()
    .valid("cash", "cheque", "online", "upi", "bank_transfer", "dd")
    .required(),
  paymentDate: Joi.date().max("now").default(() => new Date()),
  transactionId: Joi.string().optional().allow("", null),
  remarks: Joi.string().optional().allow("", null),
});

const applyDiscountSchema = Joi.object({
  amount: Joi.number().min(0).required(),
  reason: Joi.string().required(),
});

const feeQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10),
  class: Joi.string().optional(),
  academicYear: Joi.string().optional(),
  status: Joi.string()
    .valid("pending", "partial", "paid", "overdue", "waived")
    .optional(),
  student: Joi.string().hex().length(24).optional(),
  fromDate: Joi.date().optional(),
  toDate: Joi.date().optional(),
});

module.exports = {
  createFeeStructureSchema,
  updateFeeStructureSchema,
  assignFeeSchema,
  collectPaymentSchema,
  applyDiscountSchema,
  feeQuerySchema,
};