const User = require("../../../models/User.model");
const Teacher = require("../../../models/Teacher.model");
const ApiError = require("../../../utils/ApiError");
const { ROLES } = require("../../../constants/roles");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

// ── Create Teacher ────────────────────────────────────────
const createTeacher = async (data, createdBy) => {
  // 1. Check email not already taken
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) throw new ApiError(409, "Email already in use.");

  // 2. Check employee ID not already taken
  const existingTeacher = await Teacher.findOne({ employeeId: data.employeeId });
  if (existingTeacher) throw new ApiError(409, "Employee ID already exists.");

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
      role: ROLES.TEACHER,
      createdBy,
    });
  } catch (error) {
    throw new ApiError(500, "Failed to create user account.");
  }

  // 4. Create Teacher profile
  let teacher;
  try {
    teacher = await Teacher.create({
      user: user._id,
      employeeId: data.employeeId,
      joiningDate: data.joiningDate,
      employmentType: data.employmentType,
      department: data.department,
      subjects: data.subjects,
      classesAssigned: data.classesAssigned,
      isClassTeacher: data.isClassTeacher,
      classTeacherOf: data.classTeacherOf,
      qualifications: data.qualifications,
      experience: data.experience,
      salary: data.salary,
      emergencyContact: data.emergencyContact,
      remarks: data.remarks,
    });
  } catch (error) {
    // Manually rollback user if teacher creation fails
    await User.findByIdAndDelete(user._id);
    throw new ApiError(500, "Failed to create teacher profile.");
  }

  const populatedTeacher = await Teacher.findById(teacher._id).populate(
    "user",
    "-password -refreshToken"
  );

  logger.info(`✅ Teacher created: ${data.email} | EmpID: ${data.employeeId}`);
  return populatedTeacher;
};

// ── Get All Teachers ──────────────────────────────────────
const getAllTeachers = async (query) => {
  const {
    page = 1, limit = 10, search,
    department, subject,
    employmentType, status,
    sortBy = "createdAt", sortOrder = "desc",
  } = query;

  const { skip } = paginate(query, page, limit);

  const filter = {};
  if (department) filter.department = department;
  if (subject) filter.subjects = { $in: [subject] };
  if (employmentType) filter.employmentType = employmentType;
  if (status) filter.status = status;

  const sortOptions = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  let teachers = [];

  if (search) {
    // First try: search by employeeId on Teacher doc
    const byEmployeeId = await Teacher.find({
      ...filter,
      employeeId: { $regex: search, $options: "i" },
    })
      .populate("user", "-password -refreshToken")
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    if (byEmployeeId.length > 0) {
      teachers = byEmployeeId;
    } else {
      // Second try: search by name/email on User doc
      const matchingUsers = await User.find({
        role: "teacher",
        $or: [
          { firstName: { $regex: search, $options: "i" } },
          { lastName: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }).select("_id");

      const userIds = matchingUsers.map((u) => u._id);

      teachers = await Teacher.find({ ...filter, user: { $in: userIds } })
        .populate("user", "-password -refreshToken")
        .sort(sortOptions)
        .skip(skip)
        .limit(Number(limit));
    }

    return {
      teachers,
      pagination: {
        total: teachers.length,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(teachers.length / Number(limit)),
        hasNextPage: false,
        hasPrevPage: Number(page) > 1,
      },
    };
  }

  // No search — normal paginated query
  const [results, total] = await Promise.all([
    Teacher.find(filter)
      .populate("user", "-password -refreshToken")
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit)),
    Teacher.countDocuments(filter),
  ]);

  return {
    teachers: results,
    pagination: paginationResponse(total, page, limit),
  };
};
// ── Get Single Teacher ────────────────────────────────────
const getTeacherById = async (teacherId) => {
  const teacher = await Teacher.findById(teacherId).populate(
    "user",
    "-password -refreshToken"
  );
  if (!teacher) throw new ApiError(404, "Teacher not found.");
  return teacher;
};

// ── Get Teacher by User ID ────────────────────────────────
const getTeacherByUserId = async (userId) => {
  const teacher = await Teacher.findOne({ user: userId }).populate(
    "user",
    "-password -refreshToken"
  );
  if (!teacher) throw new ApiError(404, "Teacher profile not found.");
  return teacher;
};

// ── Update Teacher ────────────────────────────────────────
const updateTeacher = async (teacherId, data) => {
  const teacher = await Teacher.findById(teacherId).populate("user");
  if (!teacher) throw new ApiError(404, "Teacher not found.");

  const userFields = ["firstName", "lastName", "phone", "gender", "dateOfBirth", "address"];
  const userUpdates = {};
  const teacherUpdates = {};

  for (const [key, value] of Object.entries(data)) {
    if (userFields.includes(key)) {
      userUpdates[key] = value;
    } else {
      teacherUpdates[key] = value;
    }
  }

  await Promise.all([
    Object.keys(userUpdates).length > 0 &&
      User.findByIdAndUpdate(teacher.user._id, userUpdates, { new: true }),
    Object.keys(teacherUpdates).length > 0 &&
      Teacher.findByIdAndUpdate(teacherId, teacherUpdates, { new: true }),
  ]);

  const updated = await Teacher.findById(teacherId).populate(
    "user",
    "-password -refreshToken"
  );

  logger.info(`✅ Teacher updated: ${teacherId}`);
  return updated;
};

// ── Delete Teacher ────────────────────────────────────────
const deleteTeacher = async (teacherId) => {
  const teacher = await Teacher.findById(teacherId);
  if (!teacher) throw new ApiError(404, "Teacher not found.");

  await Promise.all([
    Teacher.findByIdAndDelete(teacherId),
    User.findByIdAndDelete(teacher.user),
  ]);

  logger.info(`🗑️ Teacher deleted: ${teacherId}`);
};

// ── Get Teacher's Own Profile ─────────────────────────────
const getMyProfile = async (userId) => {
  return await getTeacherByUserId(userId);
};

// ── Get Teacher's Assigned Classes ───────────────────────
const getAssignedClasses = async (teacherId) => {
  const teacher = await Teacher.findById(teacherId).select(
    "classesAssigned isClassTeacher classTeacherOf subjects"
  );
  if (!teacher) throw new ApiError(404, "Teacher not found.");
  return teacher;
};

module.exports = {
  createTeacher,
  getAllTeachers,
  getTeacherById,
  getTeacherByUserId,
  updateTeacher,
  deleteTeacher,
  getMyProfile,
  getAssignedClasses,
};