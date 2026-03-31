const studentService = require("../services/student.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// POST /api/v1/students
const createStudent = asyncHandler(async (req, res) => {
  const student = await studentService.createStudent(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, student, "Student created successfully."));
});

// GET /api/v1/students
const getAllStudents = asyncHandler(async (req, res) => {
  const result = await studentService.getAllStudents(req.query);
  res.status(200).json(new ApiResponse(200, result, "Students fetched successfully."));
});

// GET /api/v1/students/:id
const getStudentById = asyncHandler(async (req, res) => {
  const student = await studentService.getStudentById(req.params.id);
  res.status(200).json(new ApiResponse(200, student, "Student fetched successfully."));
});

// PUT /api/v1/students/:id
const updateStudent = asyncHandler(async (req, res) => {
  const student = await studentService.updateStudent(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, student, "Student updated successfully."));
});

// DELETE /api/v1/students/:id
const deleteStudent = asyncHandler(async (req, res) => {
  await studentService.deleteStudent(req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Student deleted successfully."));
});

// GET /api/v1/students/me (for logged in student)
const getMyProfile = asyncHandler(async (req, res) => {
  const student = await studentService.getMyProfile(req.user._id);
  res.status(200).json(new ApiResponse(200, student, "Profile fetched successfully."));
});
const getMyStudent = asyncHandler(async (req, res) => {
  const student = await studentService.getMyStudent(req.user._id);
  res.status(200).json(new ApiResponse(200, student, "Student profile fetched."));
});

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getMyProfile,
  getMyStudent
};