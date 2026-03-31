const teacherService = require("../services/teacher.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// POST /api/v1/teachers
const createTeacher = asyncHandler(async (req, res) => {
  const teacher = await teacherService.createTeacher(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, teacher, "Teacher created successfully."));
});

// GET /api/v1/teachers
const getAllTeachers = asyncHandler(async (req, res) => {
  const result = await teacherService.getAllTeachers(req.query);
  res.status(200).json(new ApiResponse(200, result, "Teachers fetched successfully."));
});

// GET /api/v1/teachers/me
const getMyProfile = asyncHandler(async (req, res) => {
  const teacher = await teacherService.getMyProfile(req.user._id);
  res.status(200).json(new ApiResponse(200, teacher, "Profile fetched successfully."));
});

// GET /api/v1/teachers/:id
const getTeacherById = asyncHandler(async (req, res) => {
  const teacher = await teacherService.getTeacherById(req.params.id);
  res.status(200).json(new ApiResponse(200, teacher, "Teacher fetched successfully."));
});

// PUT /api/v1/teachers/:id
const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await teacherService.updateTeacher(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, teacher, "Teacher updated successfully."));
});

// DELETE /api/v1/teachers/:id
const deleteTeacher = asyncHandler(async (req, res) => {
  await teacherService.deleteTeacher(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Teacher deleted successfully."));
});

// GET /api/v1/teachers/:id/classes
const getAssignedClasses = asyncHandler(async (req, res) => {
  const data = await teacherService.getAssignedClasses(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Assigned classes fetched successfully."));
});

module.exports = {
  createTeacher,
  getAllTeachers,
  getMyProfile,
  getTeacherById,
  updateTeacher,
  deleteTeacher,
  getAssignedClasses,
};