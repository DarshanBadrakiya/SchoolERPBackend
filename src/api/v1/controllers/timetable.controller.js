const timetableService = require("../services/timetable.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// POST /api/v1/timetable
const createTimetable = asyncHandler(async (req, res) => {
  const timetable = await timetableService.createTimetable(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, timetable, "Timetable created successfully."));
});

// GET /api/v1/timetable
const getAllTimetables = asyncHandler(async (req, res) => {
  const result = await timetableService.getAllTimetables(req.query);
  res.status(200).json(new ApiResponse(200, result, "Timetables fetched successfully."));
});

// GET /api/v1/timetable/active?class=10&section=A
const getActiveTimetable = asyncHandler(async (req, res) => {
  const { class: studentClass, section, academicYear } = req.query;
  if (!studentClass || !section) {
    return res.status(400).json(new ApiResponse(400, null, "class and section are required."));
  }
  const timetable = await timetableService.getActiveTimetable(studentClass, section, academicYear);
  res.status(200).json(new ApiResponse(200, timetable, "Active timetable fetched successfully."));
});

// GET /api/v1/timetable/today?class=10&section=A
const getTodaySchedule = asyncHandler(async (req, res) => {
  const { class: studentClass, section } = req.query;
  if (!studentClass || !section) {
    return res.status(400).json(new ApiResponse(400, null, "class and section are required."));
  }
  const schedule = await timetableService.getTodaySchedule(studentClass, section);
  res.status(200).json(new ApiResponse(200, schedule, "Today's schedule fetched successfully."));
});

// GET /api/v1/timetable/teacher/:teacherId
const getTeacherTimetable = asyncHandler(async (req, res) => {
  const schedule = await timetableService.getTeacherTimetable(req.params.teacherId);
  res.status(200).json(new ApiResponse(200, schedule, "Teacher timetable fetched successfully."));
});

// GET /api/v1/timetable/:id
const getTimetableById = asyncHandler(async (req, res) => {
  const timetable = await timetableService.getTimetableById(req.params.id);
  res.status(200).json(new ApiResponse(200, timetable, "Timetable fetched successfully."));
});

// PUT /api/v1/timetable/:id
const updateTimetable = asyncHandler(async (req, res) => {
  const timetable = await timetableService.updateTimetable(req.params.id, req.body, req.user._id);
  res.status(200).json(new ApiResponse(200, timetable, "Timetable updated successfully."));
});

// PATCH /api/v1/timetable/:id/day
const updateDaySchedule = asyncHandler(async (req, res) => {
  const timetable = await timetableService.updateDaySchedule(req.params.id, req.body, req.user._id);
  res.status(200).json(new ApiResponse(200, timetable, "Day schedule updated successfully."));
});

// PATCH /api/v1/timetable/:id/deactivate
const deactivateTimetable = asyncHandler(async (req, res) => {
  const timetable = await timetableService.deactivateTimetable(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse(200, timetable, "Timetable deactivated successfully."));
});

// DELETE /api/v1/timetable/:id
const deleteTimetable = asyncHandler(async (req, res) => {
  await timetableService.deleteTimetable(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Timetable deleted successfully."));
});

module.exports = {
  createTimetable,
  getAllTimetables,
  getActiveTimetable,
  getTodaySchedule,
  getTeacherTimetable,
  getTimetableById,
  updateTimetable,
  updateDaySchedule,
  deactivateTimetable,
  deleteTimetable,
};