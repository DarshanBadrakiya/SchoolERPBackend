const attendanceService = require("../services/attendance.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// POST /api/v1/attendance
const markAttendance = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.markAttendance(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, attendance, "Attendance marked successfully."));
});

// GET /api/v1/attendance
const getAllAttendance = asyncHandler(async (req, res) => {
  const result = await attendanceService.getAllAttendance(req.query);
  res.status(200).json(new ApiResponse(200, result, "Attendance records fetched successfully."));
});

// GET /api/v1/attendance/:id
const getAttendanceById = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.getAttendanceById(req.params.id);
  res.status(200).json(new ApiResponse(200, attendance, "Attendance record fetched successfully."));
});

// PUT /api/v1/attendance/:id
const updateAttendance = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.updateAttendance(
    req.params.id,
    req.body.records,
    req.user._id
  );
  res.status(200).json(new ApiResponse(200, attendance, "Attendance updated successfully."));
});

// GET /api/v1/attendance/student/:studentId/report
const getStudentAttendanceReport = asyncHandler(async (req, res) => {
  const result = await attendanceService.getStudentAttendanceReport(
    req.params.studentId,
    req.query
  );
  res.status(200).json(new ApiResponse(200, result, "Student attendance report fetched."));
});

// GET /api/v1/attendance/today?class=10&section=A
const getTodayAttendance = asyncHandler(async (req, res) => {
  const { class: studentClass, section } = req.query;
  if (!studentClass || !section) {
    return res.status(400).json(new ApiResponse(400, null, "class and section are required."));
  }
  const result = await attendanceService.getTodayAttendance(studentClass, section);
  res.status(200).json(new ApiResponse(200, result, "Today's attendance status fetched."));
});

module.exports = {
  markAttendance,
  getAllAttendance,
  getAttendanceById,
  updateAttendance,
  getStudentAttendanceReport,
  getTodayAttendance,
};