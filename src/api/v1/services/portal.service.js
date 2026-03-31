const Student = require("../../../models/Student.model");
const Attendance = require("../../../models/Attendance.model");
const FeePayment = require("../../../models/FeePayment.model");
const ExamResult = require("../../../models/ExamResult.model");
const Timetable = require("../../../models/Timetable.model");
const Announcement = require("../../../models/Announcement.model");
const Exam = require("../../../models/Exam.model");
const AcademicYear = require("../../../models/AcademicYear.model");
const ApiError = require("../../../utils/ApiError");
const { paginationResponse, paginate } = require("../../../helpers/pagination.helper");

// ════════════════════════════════════════════════════════════
// STUDENT PORTAL SERVICES
// ════════════════════════════════════════════════════════════

// ── Student Dashboard (single call = all key data) ────────
const getStudentDashboard = async (userId) => {
  // 1. Get student profile
  const student = await Student.findOne({ user: userId })
    .populate("user", "-password -refreshToken")
    .populate("busRoute");

  if (!student) throw new ApiError(404, "Student profile not found.");

  // 2. Get active academic year
  const activeYear = await AcademicYear.findOne({ isActive: true });

  // 3. Today's attendance
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayAttendance = await Attendance.findOne({
    class: student.class,
    section: student.section,
    date: today,
    type: "general",
  }).select("records summary");

  const myTodayRecord = todayAttendance?.records?.find(
    (r) => r.student.toString() === student._id.toString()
  );

  // 4. Attendance summary for current month
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const attendanceDocs = await Attendance.find({
    "records.student": student._id,
    class: student.class,
    section: student.section,
    date: { $gte: monthStart, $lte: today },
    type: "general",
  }).select("records.$");

  const monthlyStats = { total: 0, present: 0, absent: 0, late: 0 };
  attendanceDocs.forEach((doc) => {
    const record = doc.records[0];
    if (!record) return;
    monthlyStats.total++;
    if (record.status === "present") monthlyStats.present++;
    else if (record.status === "absent") monthlyStats.absent++;
    else if (record.status === "late") monthlyStats.late++;
  });
  monthlyStats.attendancePercentage =
    monthlyStats.total > 0
      ? parseFloat(
          (
            ((monthlyStats.present + monthlyStats.late) / monthlyStats.total) *
            100
          ).toFixed(2)
        )
      : 0;

  // 5. Pending fees
  const pendingFees = await FeePayment.find({
    student: student._id,
    status: { $in: ["pending", "partial", "overdue"] },
  })
    .populate("feeStructure", "name totalAmount")
    .select("totalAmount paidAmount dueAmount status dueDate");

  // 6. Recent exam results (last 3)
  const recentResults = await ExamResult.find({
    student: student._id,
    isPublished: true,
  })
    .populate("exam", "name type")
    .select("percentage grade isPassed exam")
    .sort({ createdAt: -1 })
    .limit(3);

  // 7. Upcoming exams
  const upcomingExams = await Exam.find({
    class: student.class,
    sections: student.section,
    status: { $in: ["upcoming", "ongoing"] },
    "subjects.date": { $gte: today },
  })
    .select("name type subjects")
    .sort({ "subjects.date": 1 })
    .limit(3);

  // 8. Recent announcements (last 5)
  const announcements = await Announcement.find({
    isPublished: true,
    publishAt: { $lte: new Date() },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    $and: [
      {
        $or: [
          { "targetAudience.roles": "all" },
          { "targetAudience.roles": "student" },
          { "targetAudience.classes": student.class },
        ],
      },
    ],
  })
    .select("title type priority publishAt isPinned")
    .sort({ isPinned: -1, publishAt: -1 })
    .limit(5);

  return {
    student,
    academicYear: activeYear,
    todayAttendance: {
      isMarked: !!todayAttendance,
      status: myTodayRecord?.status || null,
    },
    monthlyAttendance: monthlyStats,
    pendingFees: {
      count: pendingFees.length,
      totalDue: pendingFees.reduce((s, f) => s + f.dueAmount, 0),
      fees: pendingFees,
    },
    recentResults,
    upcomingExams,
    announcements,
  };
};

// ── Student Attendance Detail ─────────────────────────────
const getMyAttendance = async (userId, query) => {
  const student = await Student.findOne({ user: userId });
  if (!student) throw new ApiError(404, "Student profile not found.");

  const { fromDate, toDate, academicYear, page = 1, limit = 30 } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {
    "records.student": student._id,
    class: student.class,
    section: student.section,
  };

  if (academicYear) filter.academicYear = academicYear;
  if (fromDate || toDate) {
    filter.date = {};
    if (fromDate) filter.date.$gte = new Date(fromDate);
    if (toDate) filter.date.$lte = new Date(toDate);
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .select("date subject type records.$ summary")
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Attendance.countDocuments(filter),
  ]);

  // Calculate overall stats
  const stats = { total: 0, present: 0, absent: 0, late: 0, halfDay: 0, excused: 0 };
  records.forEach((doc) => {
    const record = doc.records[0];
    if (!record) return;
    stats.total++;
    if (record.status === "present") stats.present++;
    else if (record.status === "absent") stats.absent++;
    else if (record.status === "late") stats.late++;
    else if (record.status === "half_day") stats.halfDay++;
    else if (record.status === "excused") stats.excused++;
  });

  const attended = stats.present + stats.late + stats.halfDay;
  stats.attendancePercentage =
    stats.total > 0
      ? parseFloat(((attended / stats.total) * 100).toFixed(2))
      : 0;

  return {
    stats,
    records,
    pagination: paginationResponse(total, page, limit),
  };
};

// ── Student Timetable ─────────────────────────────────────
const getMyTimetable = async (userId) => {
  const student = await Student.findOne({ user: userId });
  if (!student) throw new ApiError(404, "Student profile not found.");

  const timetable = await Timetable.findOne({
    class: student.class,
    section: student.section,
    isActive: true,
  }).populate({
    path: "schedule.periods.teacher",
    select: "employeeId",
    populate: { path: "user", select: "firstName lastName" },
  });

  if (!timetable) throw new ApiError(404, "No active timetable found for your class.");
  return timetable;
};

// ── Student Fee Details ───────────────────────────────────
const getMyFees = async (userId) => {
  const student = await Student.findOne({ user: userId });
  if (!student) throw new ApiError(404, "Student profile not found.");

  const payments = await FeePayment.find({ student: student._id })
    .populate("feeStructure", "name class components totalAmount frequency")
    .populate("installments.collectedBy", "firstName lastName")
    .sort({ createdAt: -1 });

  const summary = {
    totalFees: 0,
    totalPaid: 0,
    totalDue: 0,
    totalDiscount: 0,
  };

  payments.forEach((p) => {
    summary.totalFees += p.totalAmount;
    summary.totalPaid += p.paidAmount;
    summary.totalDue += p.dueAmount;
    summary.totalDiscount += p.discount.amount;
  });

  return { summary, payments };
};

// ── Student Exam Results ──────────────────────────────────
const getMyResults = async (userId, query) => {
  const student = await Student.findOne({ user: userId });
  if (!student) throw new ApiError(404, "Student profile not found.");

  const { academicYear } = query;

  const filter = {
    student: student._id,
    isPublished: true,
  };
  if (academicYear) filter.academicYear = academicYear;

  const results = await ExamResult.find(filter)
    .populate("exam", "name type class academicYear gradingScale")
    .sort({ createdAt: -1 });

  const summary = {
    totalExams: results.length,
    passed: results.filter((r) => r.isPassed).length,
    failed: results.filter((r) => !r.isPassed).length,
    averagePercentage:
      results.length
        ? parseFloat(
            (
              results.reduce((s, r) => s + r.percentage, 0) / results.length
            ).toFixed(2)
          )
        : 0,
    averageGradePoint:
      results.length
        ? parseFloat(
            (
              results.reduce((s, r) => s + r.gradePoint, 0) / results.length
            ).toFixed(2)
          )
        : 0,
  };

  return { summary, results };
};

// ── Student Upcoming Exams ────────────────────────────────
const getMyUpcomingExams = async (userId) => {
  const student = await Student.findOne({ user: userId });
  if (!student) throw new ApiError(404, "Student profile not found.");

  const today = new Date();

  const exams = await Exam.find({
    class: student.class,
    sections: student.section,
    status: { $in: ["upcoming", "ongoing"] },
  })
    .select("name type subjects status")
    .sort({ "subjects.0.date": 1 });

  return exams;
};

// ════════════════════════════════════════════════════════════
// PARENT PORTAL SERVICES
// ════════════════════════════════════════════════════════════

// ── Get Parent's Children ─────────────────────────────────
const getMyChildren = async (userId) => {
  // Find all students where this user is a parent
  const children = await Student.find({
    "parents.user": userId,
  }).populate("user", "-password -refreshToken");

  if (!children || children.length === 0) {
    throw new ApiError(404, "No children linked to this account.");
  }

  return children;
};

// ── Parent Dashboard ──────────────────────────────────────
const getParentDashboard = async (userId) => {
  const children = await Student.find({ "parents.user": userId })
    .populate("user", "firstName lastName email gender dateOfBirth avatar");

  if (!children || children.length === 0) {
    throw new ApiError(404, "No children linked to this account.");
  }

  // Get summary for each child
  const childrenData = await Promise.all(
    children.map(async (child) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Today's attendance
      const todayAttendance = await Attendance.findOne({
        class: child.class,
        section: child.section,
        date: today,
        type: "general",
      }).select("records");

      const todayRecord = todayAttendance?.records?.find(
        (r) => r.student.toString() === child._id.toString()
      );

      // Pending fees
      const pendingFees = await FeePayment.find({
        student: child._id,
        status: { $in: ["pending", "partial", "overdue"] },
      }).select("dueAmount status dueDate");

      // Latest result
      const latestResult = await ExamResult.findOne({
        student: child._id,
        isPublished: true,
      })
        .populate("exam", "name type")
        .select("percentage grade isPassed exam")
        .sort({ createdAt: -1 });

      return {
        student: child,
        todayAttendance: {
          isMarked: !!todayAttendance,
          status: todayRecord?.status || null,
        },
        pendingFees: {
          count: pendingFees.length,
          totalDue: pendingFees.reduce((s, f) => s + f.dueAmount, 0),
        },
        latestResult,
      };
    })
  );

  // Announcements for parents
  const announcements = await Announcement.find({
    isPublished: true,
    publishAt: { $lte: new Date() },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    $and: [
      {
        $or: [
          { "targetAudience.roles": "all" },
          { "targetAudience.roles": "parent" },
        ],
      },
    ],
  })
    .select("title type priority publishAt isPinned")
    .sort({ isPinned: -1, publishAt: -1 })
    .limit(5);

  return { children: childrenData, announcements };
};

// ── Parent: Child Attendance ──────────────────────────────
const getChildAttendance = async (parentUserId, studentId, query) => {
  // Verify this student belongs to parent
  const student = await Student.findOne({
    _id: studentId,
    "parents.user": parentUserId,
  });
  if (!student) throw new ApiError(403, "You don't have access to this student's data.");

  const { fromDate, toDate, academicYear, page = 1, limit = 30 } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {
    "records.student": student._id,
    class: student.class,
    section: student.section,
  };

  if (academicYear) filter.academicYear = academicYear;
  if (fromDate || toDate) {
    filter.date = {};
    if (fromDate) filter.date.$gte = new Date(fromDate);
    if (toDate) filter.date.$lte = new Date(toDate);
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .select("date subject type records.$ summary")
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Attendance.countDocuments(filter),
  ]);

  const stats = { total: 0, present: 0, absent: 0, late: 0 };
  records.forEach((doc) => {
    const record = doc.records[0];
    if (!record) return;
    stats.total++;
    if (record.status === "present") stats.present++;
    else if (record.status === "absent") stats.absent++;
    else if (record.status === "late") stats.late++;
  });

  stats.attendancePercentage =
    stats.total > 0
      ? parseFloat(
          (((stats.present + stats.late) / stats.total) * 100).toFixed(2)
        )
      : 0;

  return {
    student,
    stats,
    records,
    pagination: paginationResponse(total, page, limit),
  };
};

// ── Parent: Child Fees ────────────────────────────────────
const getChildFees = async (parentUserId, studentId) => {
  const student = await Student.findOne({
    _id: studentId,
    "parents.user": parentUserId,
  });
  if (!student) throw new ApiError(403, "You don't have access to this student's data.");

  const payments = await FeePayment.find({ student: studentId })
    .populate("feeStructure", "name class components totalAmount frequency")
    .populate("installments.collectedBy", "firstName lastName")
    .sort({ createdAt: -1 });

  const summary = {
    totalFees: 0,
    totalPaid: 0,
    totalDue: 0,
  };

  payments.forEach((p) => {
    summary.totalFees += p.totalAmount;
    summary.totalPaid += p.paidAmount;
    summary.totalDue += p.dueAmount;
  });

  return { student, summary, payments };
};

// ── Parent: Child Results ─────────────────────────────────
const getChildResults = async (parentUserId, studentId, query) => {
  const student = await Student.findOne({
    _id: studentId,
    "parents.user": parentUserId,
  }).populate("user", "firstName lastName");

  if (!student) throw new ApiError(403, "You don't have access to this student's data.");

  const { academicYear } = query;
  const filter = { student: studentId, isPublished: true };
  if (academicYear) filter.academicYear = academicYear;

  const results = await ExamResult.find(filter)
    .populate("exam", "name type class academicYear")
    .sort({ createdAt: -1 });

  const summary = {
    totalExams: results.length,
    passed: results.filter((r) => r.isPassed).length,
    failed: results.filter((r) => !r.isPassed).length,
    averagePercentage:
      results.length
        ? parseFloat(
            (
              results.reduce((s, r) => s + r.percentage, 0) / results.length
            ).toFixed(2)
          )
        : 0,
  };

  return { student, summary, results };
};

// ── Parent: Child Timetable ───────────────────────────────
const getChildTimetable = async (parentUserId, studentId) => {
  const student = await Student.findOne({
    _id: studentId,
    "parents.user": parentUserId,
  });
  if (!student) throw new ApiError(403, "You don't have access to this student's data.");

  const timetable = await Timetable.findOne({
    class: student.class,
    section: student.section,
    isActive: true,
  }).populate({
    path: "schedule.periods.teacher",
    select: "employeeId",
    populate: { path: "user", select: "firstName lastName" },
  });

  if (!timetable) throw new ApiError(404, "No active timetable found.");
  return timetable;
};

module.exports = {
  // Student Portal
  getStudentDashboard,
  getMyAttendance,
  getMyTimetable,
  getMyFees,
  getMyResults,
  getMyUpcomingExams,
  // Parent Portal
  getMyChildren,
  getParentDashboard,
  getChildAttendance,
  getChildFees,
  getChildResults,
  getChildTimetable,
};