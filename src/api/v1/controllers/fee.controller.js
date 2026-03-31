const feeService = require("../services/fee.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// ── Fee Structure ─────────────────────────────────────────
const createFeeStructure = asyncHandler(async (req, res) => {
  const structure = await feeService.createFeeStructure(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, structure, "Fee structure created successfully."));
});

const getAllFeeStructures = asyncHandler(async (req, res) => {
  const result = await feeService.getAllFeeStructures(req.query);
  res.status(200).json(new ApiResponse(200, result, "Fee structures fetched successfully."));
});

const getFeeStructureById = asyncHandler(async (req, res) => {
  const structure = await feeService.getFeeStructureById(req.params.id);
  res.status(200).json(new ApiResponse(200, structure, "Fee structure fetched successfully."));
});

const updateFeeStructure = asyncHandler(async (req, res) => {
  const structure = await feeService.updateFeeStructure(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, structure, "Fee structure updated successfully."));
});

const deleteFeeStructure = asyncHandler(async (req, res) => {
  await feeService.deleteFeeStructure(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Fee structure deleted successfully."));
});

// ── Fee Payments ──────────────────────────────────────────
const assignFee = asyncHandler(async (req, res) => {
  const payment = await feeService.assignFee(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, payment, "Fee assigned successfully."));
});

const collectPayment = asyncHandler(async (req, res) => {
  const payment = await feeService.collectPayment(req.params.id, req.body, req.user._id);
  res.status(200).json(new ApiResponse(200, payment, "Payment collected successfully."));
});

const applyDiscount = asyncHandler(async (req, res) => {
  const payment = await feeService.applyDiscount(req.params.id, req.body, req.user._id);
  res.status(200).json(new ApiResponse(200, payment, "Discount applied successfully."));
});

const waiveFee = asyncHandler(async (req, res) => {
  const payment = await feeService.waiveFee(req.params.id, req.body.reason, req.user._id);
  res.status(200).json(new ApiResponse(200, payment, "Fee waived successfully."));
});

const getAllPayments = asyncHandler(async (req, res) => {
  const result = await feeService.getAllPayments(req.query);
  res.status(200).json(new ApiResponse(200, result, "Payments fetched successfully."));
});

const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await feeService.getPaymentById(req.params.id);
  res.status(200).json(new ApiResponse(200, payment, "Payment fetched successfully."));
});

const getStudentFeeReport = asyncHandler(async (req, res) => {
  const report = await feeService.getStudentFeeReport(req.params.studentId);
  res.status(200).json(new ApiResponse(200, report, "Student fee report fetched successfully."));
});

const getOverdueFees = asyncHandler(async (req, res) => {
  const result = await feeService.getOverdueFees(req.query);
  res.status(200).json(new ApiResponse(200, result, "Overdue fees fetched successfully."));
});

const getFeeSummaryReport = asyncHandler(async (req, res) => {
  const report = await feeService.getFeeSummaryReport(req.query.academicYear);
  res.status(200).json(new ApiResponse(200, report, "Fee summary report fetched successfully."));
});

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