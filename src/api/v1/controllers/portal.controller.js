const portalService = require("../services/portal.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// ════════════════════════════════════════════════════════════
// STUDENT PORTAL
// ════════════════════════════════════════════════════════════

const getStudentDashboard = asyncHandler(async (req, res) => {
  const data = await portalService.getStudentDashboard(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Student dashboard fetched."));
});

const getMyAttendance = asyncHandler(async (req, res) => {
  const data = await portalService.getMyAttendance(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, data, "Attendance fetched successfully."));
});

const getMyTimetable = asyncHandler(async (req, res) => {
  const data = await portalService.getMyTimetable(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Timetable fetched successfully."));
});

const getMyFees = asyncHandler(async (req, res) => {
  const data = await portalService.getMyFees(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Fee details fetched successfully."));
});

const getMyResults = asyncHandler(async (req, res) => {
  const data = await portalService.getMyResults(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, data, "Results fetched successfully."));
});

const getMyUpcomingExams = asyncHandler(async (req, res) => {
  const data = await portalService.getMyUpcomingExams(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Upcoming exams fetched."));
});

// ════════════════════════════════════════════════════════════
// PARENT PORTAL
// ════════════════════════════════════════════════════════════

const getParentDashboard = asyncHandler(async (req, res) => {
  const data = await portalService.getParentDashboard(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Parent dashboard fetched."));
});

const getMyChildren = asyncHandler(async (req, res) => {
  const data = await portalService.getMyChildren(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Children fetched successfully."));
});

const getChildAttendance = asyncHandler(async (req, res) => {
  const data = await portalService.getChildAttendance(
    req.user._id,
    req.params.studentId,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Child attendance fetched."));
});

const getChildFees = asyncHandler(async (req, res) => {
  const data = await portalService.getChildFees(
    req.user._id,
    req.params.studentId
  );
  res.status(200).json(new ApiResponse(200, data, "Child fee details fetched."));
});

const getChildResults = asyncHandler(async (req, res) => {
  const data = await portalService.getChildResults(
    req.user._id,
    req.params.studentId,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Child results fetched."));
});

const getChildTimetable = asyncHandler(async (req, res) => {
  const data = await portalService.getChildTimetable(
    req.user._id,
    req.params.studentId
  );
  res.status(200).json(new ApiResponse(200, data, "Child timetable fetched."));
});

module.exports = {
  // Student
  getStudentDashboard,
  getMyAttendance,
  getMyTimetable,
  getMyFees,
  getMyResults,
  getMyUpcomingExams,
  // Parent
  getParentDashboard,
  getMyChildren,
  getChildAttendance,
  getChildFees,
  getChildResults,
  getChildTimetable,
};