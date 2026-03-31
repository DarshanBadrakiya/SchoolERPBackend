const academicService = require("../services/academic.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// ── Academic Year ─────────────────────────────────────────
const createAcademicYear = asyncHandler(async (req, res) => {
  const year = await academicService.createAcademicYear(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, year, "Academic year created successfully."));
});

const getAllAcademicYears = asyncHandler(async (req, res) => {
  const years = await academicService.getAllAcademicYears();
  res.status(200).json(new ApiResponse(200, years, "Academic years fetched successfully."));
});

const getActiveAcademicYear = asyncHandler(async (req, res) => {
  const year = await academicService.getActiveAcademicYear();
  res.status(200).json(new ApiResponse(200, year, "Active academic year fetched."));
});

const getAcademicYearById = asyncHandler(async (req, res) => {
  const year = await academicService.getAcademicYearById(req.params.id);
  res.status(200).json(new ApiResponse(200, year, "Academic year fetched successfully."));
});

const updateAcademicYear = asyncHandler(async (req, res) => {
  const year = await academicService.updateAcademicYear(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, year, "Academic year updated successfully."));
});

const setActiveAcademicYear = asyncHandler(async (req, res) => {
  const year = await academicService.setActiveAcademicYear(req.params.id);
  res.status(200).json(new ApiResponse(200, year, "Active academic year set successfully."));
});

const addHoliday = asyncHandler(async (req, res) => {
  const year = await academicService.addHoliday(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, year, "Holiday added successfully."));
});

const removeHoliday = asyncHandler(async (req, res) => {
  const year = await academicService.removeHoliday(req.params.id, req.params.holidayId);
  res.status(200).json(new ApiResponse(200, year, "Holiday removed successfully."));
});

const deleteAcademicYear = asyncHandler(async (req, res) => {
  await academicService.deleteAcademicYear(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Academic year deleted successfully."));
});

// ── Class ─────────────────────────────────────────────────
const createClass = asyncHandler(async (req, res) => {
  const cls = await academicService.createClass(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, cls, "Class created successfully."));
});

const getAllClasses = asyncHandler(async (req, res) => {
  const classes = await academicService.getAllClasses(req.query);
  res.status(200).json(new ApiResponse(200, classes, "Classes fetched successfully."));
});

const getClassById = asyncHandler(async (req, res) => {
  const cls = await academicService.getClassById(req.params.id);
  res.status(200).json(new ApiResponse(200, cls, "Class fetched successfully."));
});

const updateClass = asyncHandler(async (req, res) => {
  const cls = await academicService.updateClass(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, cls, "Class updated successfully."));
});

const addSection = asyncHandler(async (req, res) => {
  const cls = await academicService.addSection(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, cls, "Section added successfully."));
});

const removeSection = asyncHandler(async (req, res) => {
  const cls = await academicService.removeSection(req.params.id, req.params.sectionId);
  res.status(200).json(new ApiResponse(200, cls, "Section removed successfully."));
});

const deleteClass = asyncHandler(async (req, res) => {
  await academicService.deleteClass(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Class deleted successfully."));
});

// ── Subject ───────────────────────────────────────────────
const createSubject = asyncHandler(async (req, res) => {
  const subject = await academicService.createSubject(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, subject, "Subject created successfully."));
});

const getAllSubjects = asyncHandler(async (req, res) => {
  const subjects = await academicService.getAllSubjects(req.query);
  res.status(200).json(new ApiResponse(200, subjects, "Subjects fetched successfully."));
});

const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await academicService.getSubjectById(req.params.id);
  res.status(200).json(new ApiResponse(200, subject, "Subject fetched successfully."));
});

const updateSubject = asyncHandler(async (req, res) => {
  const subject = await academicService.updateSubject(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, subject, "Subject updated successfully."));
});

const assignTeacherToSubject = asyncHandler(async (req, res) => {
  const subject = await academicService.assignTeacherToSubject(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, subject, "Teacher assigned successfully."));
});

const removeTeacherFromSubject = asyncHandler(async (req, res) => {
  const subject = await academicService.removeTeacherFromSubject(
    req.params.id,
    req.params.teacherId
  );
  res.status(200).json(new ApiResponse(200, subject, "Teacher removed successfully."));
});

const deleteSubject = asyncHandler(async (req, res) => {
  await academicService.deleteSubject(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Subject deleted successfully."));
});

module.exports = {
  createAcademicYear, getAllAcademicYears, getAcademicYearById,
  getActiveAcademicYear, updateAcademicYear, setActiveAcademicYear,
  addHoliday, removeHoliday, deleteAcademicYear,
  createClass, getAllClasses, getClassById,
  updateClass, addSection, removeSection, deleteClass,
  createSubject, getAllSubjects, getSubjectById,
  updateSubject, assignTeacherToSubject, removeTeacherFromSubject, deleteSubject,
};