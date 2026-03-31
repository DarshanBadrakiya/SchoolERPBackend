const FeeStructure = require("../../../models/FeeStructure.model");
const FeePayment = require("../../../models/FeePayment.model");
const Student = require("../../../models/Student.model");
const ApiError = require("../../../utils/ApiError");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

// ── Generate receipt number ───────────────────────────────
const generateReceiptNumber = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return `RCP-${timestamp}-${random}`;
};

// ════════════════════════════════════════════════════════════
// FEE STRUCTURE SERVICES
// ════════════════════════════════════════════════════════════

const createFeeStructure = async (data, createdBy) => {
  const existing = await FeeStructure.findOne({
    class: data.class,
    academicYear: data.academicYear,
    name: data.name,
  });

  if (existing) throw new ApiError(409, "Fee structure with this name already exists for this class and year.");

  const structure = await FeeStructure.create({ ...data, createdBy });
  logger.info(`✅ Fee structure created: ${structure.name}`);
  return structure;
};

const getAllFeeStructures = async (query) => {
  const { page = 1, limit = 10, class: studentClass, academicYear } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {};
  if (studentClass) filter.class = studentClass;
  if (academicYear) filter.academicYear = academicYear;

  const [structures, total] = await Promise.all([
    FeeStructure.find(filter)
      .populate("createdBy", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    FeeStructure.countDocuments(filter),
  ]);

  return { structures, pagination: paginationResponse(total, page, limit) };
};

const getFeeStructureById = async (id) => {
  const structure = await FeeStructure.findById(id).populate("createdBy", "firstName lastName");
  if (!structure) throw new ApiError(404, "Fee structure not found.");
  return structure;
};

const updateFeeStructure = async (id, data) => {
  const structure = await FeeStructure.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!structure) throw new ApiError(404, "Fee structure not found.");
  logger.info(`✅ Fee structure updated: ${id}`);
  return structure;
};

const deleteFeeStructure = async (id) => {
  // Check if any payments are linked to this structure
  const linkedPayments = await FeePayment.countDocuments({ feeStructure: id });
  if (linkedPayments > 0) {
    throw new ApiError(400, "Cannot delete fee structure with existing payments. Deactivate it instead.");
  }
  const structure = await FeeStructure.findByIdAndDelete(id);
  if (!structure) throw new ApiError(404, "Fee structure not found.");
  logger.info(`🗑️ Fee structure deleted: ${id}`);
};

// ════════════════════════════════════════════════════════════
// FEE PAYMENT SERVICES
// ════════════════════════════════════════════════════════════

const assignFee = async (data, assignedBy) => {
  const { student, feeStructure, academicYear, dueDate, discount, remarks } = data;

  // 1. Verify student exists
  const studentDoc = await Student.findById(student);
  if (!studentDoc) throw new ApiError(404, "Student not found.");

  // 2. Verify fee structure exists
  const structure = await FeeStructure.findById(feeStructure);
  if (!structure) throw new ApiError(404, "Fee structure not found.");
  if (!structure.isActive) throw new ApiError(400, "This fee structure is inactive.");

  // 3. Check not already assigned
  const existing = await FeePayment.findOne({ student, feeStructure });
  if (existing) throw new ApiError(409, "Fee already assigned to this student.");

  // 4. Calculate amounts
  const discountAmount = discount?.amount || 0;
  const netAmount = structure.totalAmount - discountAmount;

  if (discountAmount > structure.totalAmount) {
    throw new ApiError(400, "Discount cannot exceed total fee amount.");
  }

  const payment = await FeePayment.create({
    student,
    feeStructure,
    academicYear,
    totalAmount: structure.totalAmount,
    discount: {
      amount: discountAmount,
      reason: discount?.reason || null,
      approvedBy: discountAmount > 0 ? assignedBy : null,
    },
    netAmount,
    dueAmount: netAmount,
    dueDate,
    remarks,
  });

  await payment.populate([
    { path: "student", populate: { path: "user", select: "firstName lastName" } },
    { path: "feeStructure", select: "name class totalAmount" },
  ]);

  logger.info(`✅ Fee assigned: Student ${student} | Structure: ${feeStructure}`);
  return payment;
};

const collectPayment = async (paymentId, data, collectedBy) => {
  const { amount, paymentMode, paymentDate, transactionId, remarks } = data;

  const payment = await FeePayment.findById(paymentId);
  if (!payment) throw new ApiError(404, "Fee payment record not found.");

  if (payment.status === "paid") {
    throw new ApiError(400, "This fee is already fully paid.");
  }

  if (payment.status === "waived") {
    throw new ApiError(400, "This fee has been waived.");
  }

  // Check amount doesn't exceed due amount
  if (amount > payment.dueAmount) {
    throw new ApiError(
      400,
      `Payment amount (${amount}) exceeds due amount (${payment.dueAmount}).`
    );
  }

  // Add installment
  payment.installments.push({
    amount,
    paymentMode,
    paymentDate: paymentDate || new Date(),
    transactionId: transactionId || null,
    receiptNumber: generateReceiptNumber(),
    collectedBy,
    remarks: remarks || null,
  });

  // Calculate late fine if overdue
  if (new Date() > payment.dueDate && payment.lateFine === 0) {
    const structure = await FeeStructure.findById(payment.feeStructure);
    if (structure?.lateFinePerDay > 0) {
      const daysLate = Math.floor(
        (Date.now() - payment.dueDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      payment.lateFine = daysLate * structure.lateFinePerDay;
    }
  }

  await payment.save(); // triggers pre-save to recalculate totals

  await payment.populate([
    { path: "student", populate: { path: "user", select: "firstName lastName" } },
    { path: "feeStructure", select: "name class" },
    { path: "installments.collectedBy", select: "firstName lastName" },
  ]);

  logger.info(
    `✅ Payment collected: ${amount} | Receipt: ${payment.installments.at(-1).receiptNumber}`
  );
  return payment;
};

const applyDiscount = async (paymentId, data, approvedBy) => {
  const { amount, reason } = data;

  const payment = await FeePayment.findById(paymentId);
  if (!payment) throw new ApiError(404, "Fee payment record not found.");
  if (payment.status === "paid") throw new ApiError(400, "Cannot apply discount to a paid fee.");

  if (amount > payment.totalAmount) {
    throw new ApiError(400, "Discount cannot exceed total fee amount.");
  }

  payment.discount = { amount, reason, approvedBy };
  await payment.save();

  logger.info(`✅ Discount applied: ${amount} to payment ${paymentId}`);
  return payment;
};

const waiveFee = async (paymentId, reason, waivedBy) => {
  const payment = await FeePayment.findById(paymentId);
  if (!payment) throw new ApiError(404, "Fee payment record not found.");
  if (payment.status === "paid") throw new ApiError(400, "Cannot waive a paid fee.");

  payment.status = "waived";
  payment.remarks = `Waived by admin. Reason: ${reason}`;
  await payment.save();

  logger.info(`✅ Fee waived: ${paymentId} | Reason: ${reason}`);
  return payment;
};

const getAllPayments = async (query) => {
  const {
    page = 1, limit = 10,
    class: studentClass,
    academicYear, status,
    student, fromDate, toDate,
  } = query;

  const { skip } = paginate(query, page, limit);
  const filter = {};

  if (academicYear) filter.academicYear = academicYear;
  if (status) filter.status = status;
  if (student) filter.student = student;
  if (fromDate || toDate) {
    filter.dueDate = {};
    if (fromDate) filter.dueDate.$gte = new Date(fromDate);
    if (toDate) filter.dueDate.$lte = new Date(toDate);
  }

  // Filter by class requires joining through feeStructure
  if (studentClass) {
    const structures = await FeeStructure.find({ class: studentClass }).select("_id");
    filter.feeStructure = { $in: structures.map((s) => s._id) };
  }

  const [payments, total] = await Promise.all([
    FeePayment.find(filter)
      .populate({ path: "student", populate: { path: "user", select: "firstName lastName" } })
      .populate("feeStructure", "name class totalAmount")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    FeePayment.countDocuments(filter),
  ]);

  return { payments, pagination: paginationResponse(total, page, limit) };
};

const getPaymentById = async (id) => {
  const payment = await FeePayment.findById(id)
    .populate({ path: "student", populate: { path: "user", select: "firstName lastName" } })
    .populate("feeStructure", "name class components totalAmount")
    .populate("installments.collectedBy", "firstName lastName")
    .populate("discount.approvedBy", "firstName lastName");

  if (!payment) throw new ApiError(404, "Payment record not found.");
  return payment;
};

const getStudentFeeReport = async (studentId) => {
  const student = await Student.findById(studentId).populate("user", "firstName lastName");
  if (!student) throw new ApiError(404, "Student not found.");

  const payments = await FeePayment.find({ student: studentId })
    .populate("feeStructure", "name class components totalAmount frequency")
    .populate("installments.collectedBy", "firstName lastName")
    .sort({ createdAt: -1 });

  const summary = {
    totalFees: 0,
    totalPaid: 0,
    totalDue: 0,
    totalDiscount: 0,
    totalLateFine: 0,
    paymentCount: payments.length,
  };

  payments.forEach((p) => {
    summary.totalFees += p.totalAmount;
    summary.totalPaid += p.paidAmount;
    summary.totalDue += p.dueAmount;
    summary.totalDiscount += p.discount.amount;
    summary.totalLateFine += p.lateFine;
  });

  return { student, summary, payments };
};

const getOverdueFees = async (query) => {
  const { page = 1, limit = 10 } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {
    status: { $in: ["pending", "partial"] },
    dueDate: { $lt: new Date() },
  };

  const [payments, total] = await Promise.all([
    FeePayment.find(filter)
      .populate({ path: "student", populate: { path: "user", select: "firstName lastName" } })
      .populate("feeStructure", "name class lateFinePerDay")
      .sort({ dueDate: 1 })
      .skip(skip)
      .limit(Number(limit)),
    FeePayment.countDocuments(filter),
  ]);

  return { payments, pagination: paginationResponse(total, page, limit) };
};

const getFeeSummaryReport = async (academicYear) => {
  const matchStage = academicYear ? { academicYear } : {};

  const summary = await FeePayment.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalAmount: { $sum: "$totalAmount" },
        paidAmount: { $sum: "$paidAmount" },
        dueAmount: { $sum: "$dueAmount" },
      },
    },
  ]);

  const totals = await FeePayment.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalFees: { $sum: "$totalAmount" },
        totalCollected: { $sum: "$paidAmount" },
        totalDue: { $sum: "$dueAmount" },
        totalDiscount: { $sum: "$discount.amount" },
        totalLateFine: { $sum: "$lateFine" },
        count: { $sum: 1 },
      },
    },
  ]);

  return {
    byStatus: summary,
    overall: totals[0] || {},
  };
};

module.exports = {
  createFeeStructure,
  getAllFeeStructures,
  getFeeStructureById,
  updateFeeStructure,
  deleteFeeStructure,
  assignFee,
  collectPayment,
  applyDiscount,
  waiveFee,
  getAllPayments,
  getPaymentById,
  getStudentFeeReport,
  getOverdueFees,
  getFeeSummaryReport,
};