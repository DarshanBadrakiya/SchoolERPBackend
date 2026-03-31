const Attendance = require("../../../models/Attendance.model");
const Student = require("../../../models/Student.model");
const ApiError = require("../../../utils/ApiError");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

// ── Mark Attendance ───────────────────────────────────────
const markAttendance = async (data, markedBy) => {
  const { class: studentClass, section, date, academicYear, subject, type, records } = data;

  // Normalize date to start of day for consistent comparison
  const attendanceDate = new Date(date);
  attendanceDate.setHours(0, 0, 0, 0);

  // 1. Check if attendance already marked for this class/date/subject
  const existing = await Attendance.findOne({
    class: studentClass,
    section: section.toUpperCase(),
    date: attendanceDate,
    subject: subject || null,
  });

  if (existing) {
    throw new ApiError(
      409,
      `Attendance already marked for Class ${studentClass}-${section} on this date.`
    );
  }

  // 2. Validate all student IDs belong to this class/section
  const studentIds = records.map((r) => r.student);
  const students = await Student.find({
    _id: { $in: studentIds },
    class: studentClass,
    section: section.toUpperCase(),
    status: "active",
  });

  if (students.length !== studentIds.length) {
    throw new ApiError(
      400,
      "Some student IDs are invalid or don't belong to this class/section."
    );
  }

  // 3. Create attendance record
  const attendance = await Attendance.create({
    class: studentClass,
    section: section.toUpperCase(),
    date: attendanceDate,
    academicYear,
    subject: subject || null,
    type: type || "general",
    markedBy,
    records,
  });

  await attendance.populate([
    { path: "markedBy", select: "firstName lastName email" },
    { path: "records.student", populate: { path: "user", select: "firstName lastName" } },
  ]);

  logger.info(
    `✅ Attendance marked: Class ${studentClass}-${section} | Date: ${attendanceDate.toDateString()} | By: ${markedBy}`
  );
  return attendance;
};

// ── Get All Attendance Records ────────────────────────────
const getAllAttendance = async (query) => {
  const {
    page = 1, limit = 10,
    class: studentClass, section,
    date, fromDate, toDate,
    academicYear, subject, type,
  } = query;

  const { skip } = paginate(query, page, limit);

  const filter = {};
  if (studentClass) filter.class = studentClass;
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;
  if (subject) filter.subject = subject;
  if (type) filter.type = type;

  // Date filtering
  if (date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    filter.date = d;
  } else if (fromDate || toDate) {
    filter.date = {};
    if (fromDate) filter.date.$gte = new Date(fromDate);
    if (toDate) filter.date.$lte = new Date(toDate);
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate("markedBy", "firstName lastName email")
      .select("-records") // exclude per-student records in list view
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Attendance.countDocuments(filter),
  ]);

  return {
    records,
    pagination: paginationResponse(total, page, limit),
  };
};

// ── Get Single Attendance Record (with all students) ──────
const getAttendanceById = async (attendanceId) => {
  const attendance = await Attendance.findById(attendanceId)
    .populate("markedBy", "firstName lastName email")
    .populate({
      path: "records.student",
      populate: { path: "user", select: "firstName lastName" },
    });

  if (!attendance) throw new ApiError(404, "Attendance record not found.");
  return attendance;
};

// ── Update Attendance (edit existing records) ─────────────
const updateAttendance = async (attendanceId, records, editedBy) => {
  const attendance = await Attendance.findById(attendanceId);
  if (!attendance) throw new ApiError(404, "Attendance record not found.");

  // Only allow edit within 24 hours
  const hoursSinceMarked = (Date.now() - attendance.createdAt) / (1000 * 60 * 60);
  if (hoursSinceMarked > 24) {
    throw new ApiError(403, "Attendance can only be edited within 24 hours of marking.");
  }

  attendance.records = records;
  attendance.isEdited = true;
  attendance.editedBy = editedBy;
  attendance.editedAt = new Date();

  await attendance.save(); // triggers pre-save to recalculate summary

  await attendance.populate([
    { path: "markedBy", select: "firstName lastName email" },
    { path: "editedBy", select: "firstName lastName email" },
    { path: "records.student", populate: { path: "user", select: "firstName lastName" } },
  ]);

  logger.info(`✅ Attendance updated: ${attendanceId} | By: ${editedBy}`);
  return attendance;
};

// ── Get Student Attendance Report ─────────────────────────
const getStudentAttendanceReport = async (studentId, query) => {
  const { fromDate, toDate, academicYear, subject } = query;

  // Verify student exists
  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found.");

  // Build filter for attendance records containing this student
  const filter = {
    "records.student": studentId,
    class: student.class,
    section: student.section,
  };

  if (academicYear) filter.academicYear = academicYear;
  if (subject) filter.subject = subject;
  if (fromDate || toDate) {
    filter.date = {};
    if (fromDate) filter.date.$gte = new Date(fromDate);
    if (toDate) filter.date.$lte = new Date(toDate);
  }

  const attendanceRecords = await Attendance.find(filter)
    .select("date subject type records.$") // $ = only matching student's record
    .sort({ date: -1 });

  // Calculate summary stats
  const stats = {
    total: attendanceRecords.length,
    present: 0,
    absent: 0,
    late: 0,
    halfDay: 0,
    excused: 0,
    attendancePercentage: 0,
  };

  attendanceRecords.forEach((record) => {
    const studentRecord = record.records[0]; // $ operator returns matched record
    if (!studentRecord) return;

    if (studentRecord.status === "present") stats.present++;
    else if (studentRecord.status === "absent") stats.absent++;
    else if (studentRecord.status === "late") stats.late++;
    else if (studentRecord.status === "half_day") stats.halfDay++;
    else if (studentRecord.status === "excused") stats.excused++;
  });

  // Calculate percentage (present + late counted as attended)
  const attended = stats.present + stats.late + stats.halfDay;
  stats.attendancePercentage =
    stats.total > 0 ? ((attended / stats.total) * 100).toFixed(2) : 0;

  return { student, stats, records: attendanceRecords };
};

// ── Get Today's Attendance Status for a Class ─────────────
const getTodayAttendance = async (studentClass, section) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const attendance = await Attendance.findOne({
    class: studentClass,
    section: section.toUpperCase(),
    date: today,
    type: "general",
  }).populate("markedBy", "firstName lastName");

  return {
    isMarked: !!attendance,
    attendance: attendance || null,
  };
};

module.exports = {
  markAttendance,
  getAllAttendance,
  getAttendanceById,
  updateAttendance,
  getStudentAttendanceReport,
  getTodayAttendance,
};