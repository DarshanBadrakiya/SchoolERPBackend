const mongoose = require("mongoose");
const User = require("../../../models/User.model");
const Student = require("../../../models/Student.model");
const ApiError = require("../../../utils/ApiError");
const { ROLES } = require("../../../constants/roles");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

// ── Create Student ────────────────────────────────────────
// ── Create Student ────────────────────────────────────────
const createStudent = async (data, createdBy) => {
  // 1. Check email not already taken
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) throw new ApiError(409, "Email already in use.");

  // 2. Check admission number not already taken
  const existingStudent = await Student.findOne({
    admissionNumber: data.admissionNumber,
  });
  if (existingStudent) throw new ApiError(409, "Admission number already exists.");

  // 3. Create User account
  let user;
  try {
    user = await User.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      password: data.password,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      address: data.address,
      role: ROLES.STUDENT,
      createdBy,
    });
  } catch (error) {
    throw new ApiError(500, "Failed to create user account.");
  }

  // 4. Create Student profile (if this fails, clean up the user)
  let student;
  try {
    student = await Student.create({
      user: user._id,
      admissionNumber: data.admissionNumber,
      admissionDate: data.admissionDate,
      class: data.class,
      section: data.section,
      rollNumber: data.rollNumber,
      academicYear: data.academicYear,
      parents: data.parents,
      bloodGroup: data.bloodGroup,
      medicalConditions: data.medicalConditions,
      transportRequired: data.transportRequired,
      previousSchool: data.previousSchool,
      remarks: data.remarks,
    });
  } catch (error) {
    // Manually rollback — delete the user we just created
    await User.findByIdAndDelete(user._id);
    throw new ApiError(500, "Failed to create student profile.");
  }

  // 5. Return populated student
  const populatedStudent = await Student.findById(student._id).populate(
    "user",
    "-password -refreshToken"
  );

  logger.info(`✅ Student created: ${data.email} | Admission: ${data.admissionNumber}`);
  return populatedStudent;
};

// ── Get All Students (with filters + pagination) ──────────
const getAllStudents = async (query) => {
  const {
    page = 1, limit = 10, search,
    class: studentClass, section,
    academicYear, status,
    sortBy = "createdAt", sortOrder = "desc",
  } = query;

  const { skip } = paginate(query, page, limit);

  const filter = {};
  if (studentClass) filter.class = studentClass;
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;
  if (status) filter.status = status;

  // Search by admissionNumber on Student doc
  if (search) {
    filter.admissionNumber = { $regex: search, $options: "i" };
  }

  const sortOptions = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  let students = await Student.find(filter)
    .populate("user", "-password -refreshToken")
    .sort(sortOptions)
    .skip(skip)
    .limit(Number(limit));

  // If search didn't match admissionNumber, try name/email via User
  if (search) {
    const hasResults = students.length > 0;
    if (!hasResults) {
      // Search by name/email: find matching users first, then find their students
      const matchingUsers = await User.find({
        role: "student",
        $or: [
          { firstName: { $regex: search, $options: "i" } },
          { lastName: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }).select("_id");

      const userIds = matchingUsers.map((u) => u._id);
      const nameFilter = { ...filter, user: { $in: userIds } };
      delete nameFilter.admissionNumber; // remove the failed admissionNumber filter

      students = await Student.find(nameFilter)
        .populate("user", "-password -refreshToken")
        .sort(sortOptions)
        .skip(skip)
        .limit(Number(limit));
    }
  }

  const total = students.length; // use actual result count for searched queries
  const paginationData = search
    ? { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
    : paginationResponse(await Student.countDocuments(filter), page, limit);

  return { students, pagination: paginationData };
};

// ── Get Single Student ────────────────────────────────────
const getStudentById = async (studentId) => {
  const student = await Student.findById(studentId).populate(
    "user",
    "-password -refreshToken"
  );
  if (!student) throw new ApiError(404, "Student not found.");
  return student;
};

// ── Get Student by User ID ────────────────────────────────
const getStudentByUserId = async (userId) => {
  const student = await Student.findOne({ user: userId }).populate(
    "user",
    "-password -refreshToken"
  );
  if (!student) throw new ApiError(404, "Student profile not found.");
  return student;
};

// ── Update Student ────────────────────────────────────────
const updateStudent = async (studentId, data) => {
  const student = await Student.findById(studentId).populate("user");
  if (!student) throw new ApiError(404, "Student not found.");

  // Separate user fields from student fields
  const userFields = ["firstName", "lastName", "phone", "gender", "dateOfBirth", "address"];
  const userUpdates = {};
  const studentUpdates = {};

  for (const [key, value] of Object.entries(data)) {
    if (userFields.includes(key)) {
      userUpdates[key] = value;
    } else {
      studentUpdates[key] = value;
    }
  }

  // Update both in parallel
  await Promise.all([
    Object.keys(userUpdates).length > 0 &&
      User.findByIdAndUpdate(student.user._id, userUpdates, { new: true }),
    Object.keys(studentUpdates).length > 0 &&
      Student.findByIdAndUpdate(studentId, studentUpdates, { new: true }),
  ]);

  const updated = await Student.findById(studentId).populate(
    "user",
    "-password -refreshToken"
  );

  logger.info(`Student updated: ${studentId}`);
  return updated;
};

// ── Delete Student ────────────────────────────────────────
const deleteStudent = async (studentId) => {
  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found.");

  // Delete both student profile and user account
  await Promise.all([
    Student.findByIdAndDelete(studentId),
    User.findByIdAndDelete(student.user),
  ]);

  logger.info(`Student deleted: ${studentId}`);
};

// ── Get Student's Own Profile (for student role) ──────────
const getMyProfile = async (userId) => {
  return await getStudentByUserId(userId);
};
const getMyStudent = async (userId) => {
  const student = await Student.findOne({ user: userId })
    .populate({ path: "user", select: "-password -refreshToken" })
    .populate("class");

  if (!student) {
    throw new ApiError(404, "No student profile linked to your account.");
  }

  return student;
};
module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  getStudentByUserId,
  updateStudent,
  deleteStudent,
  getMyProfile,
  getMyStudent
};