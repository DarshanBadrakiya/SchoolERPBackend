const examService = require("../services/exam.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// ── Exam ──────────────────────────────────────────────────
const createExam = asyncHandler(async (req, res) => {
  const exam = await examService.createExam(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, exam, "Exam created successfully."));
});

const getAllExams = asyncHandler(async (req, res) => {
  const result = await examService.getAllExams(req.query);
  res.status(200).json(new ApiResponse(200, result, "Exams fetched successfully."));
});

const getExamById = asyncHandler(async (req, res) => {
  const exam = await examService.getExamById(req.params.id);
  res.status(200).json(new ApiResponse(200, exam, "Exam fetched successfully."));
});

const updateExam = asyncHandler(async (req, res) => {
  const exam = await examService.updateExam(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, exam, "Exam updated successfully."));
});

const deleteExam = asyncHandler(async (req, res) => {
  await examService.deleteExam(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Exam deleted successfully."));
});

// ── Results ───────────────────────────────────────────────
const enterResult = asyncHandler(async (req, res) => {
  const result = await examService.enterResult(req.params.id, req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, result, "Result entered successfully."));
});

const bulkEnterResults = asyncHandler(async (req, res) => {
  const result = await examService.bulkEnterResults(
    req.params.id,
    req.body.results,
    req.user._id
  );
  res.status(201).json(new ApiResponse(201, result, "Results entered successfully."));
});

const getExamResults = asyncHandler(async (req, res) => {
  const result = await examService.getExamResults(req.params.id, req.query);
  res.status(200).json(new ApiResponse(200, result, "Exam results fetched successfully."));
});

const getStudentResult = asyncHandler(async (req, res) => {
  const result = await examService.getStudentResult(
    req.params.id,
    req.params.studentId
  );
  res.status(200).json(new ApiResponse(200, result, "Student result fetched successfully."));
});

const publishResults = asyncHandler(async (req, res) => {
  const result = await examService.publishResults(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse(200, result, "Results published successfully."));
});

const getStudentAllResults = asyncHandler(async (req, res) => {
  const result = await examService.getStudentAllResults(
    req.params.studentId,
    req.query
  );
  res.status(200).json(new ApiResponse(200, result, "Student results fetched successfully."));
});

const getClassResultSummary = asyncHandler(async (req, res) => {
  const result = await examService.getClassResultSummary(req.params.id);
  res.status(200).json(new ApiResponse(200, result, "Class result summary fetched."));
});

module.exports = {
  createExam,
  getAllExams,
  getExamById,
  updateExam,
  deleteExam,
  enterResult,
  bulkEnterResults,
  getExamResults,
  getStudentResult,
  publishResults,
  getStudentAllResults,
  getClassResultSummary,
};