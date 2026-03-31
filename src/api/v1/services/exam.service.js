const Exam = require("../../../models/Exam.model");
const ExamResult = require("../../../models/ExamResult.model");
const Student = require("../../../models/Student.model");
const ApiError = require("../../../utils/ApiError");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

// ════════════════════════════════════════════════════════════
// EXAM SERVICES
// ════════════════════════════════════════════════════════════

const createExam = async (data, createdBy) => {
  // Check for duplicate exam name in same class/year
  const existing = await Exam.findOne({
    name: data.name,
    class: data.class,
    academicYear: data.academicYear,
  });
  if (existing) throw new ApiError(409, "Exam with this name already exists for this class and year.");

  // Validate passing marks don't exceed total marks
  for (const subject of data.subjects) {
    if (subject.passingMarks > subject.totalMarks) {
      throw new ApiError(
        400,
        `Passing marks cannot exceed total marks for subject: ${subject.subject}`
      );
    }
  }

  const exam = await Exam.create({ ...data, createdBy });
  logger.info(`✅ Exam created: ${exam.name} | Class ${exam.class} | ${exam.academicYear}`);
  return exam;
};

const getAllExams = async (query) => {
  const {
    class: studentClass, academicYear,
    type, status,
    page = 1, limit = 10,
  } = query;

  const { skip } = paginate(query, page, limit);
  const filter = {};

  if (studentClass) filter.class = studentClass;
  if (academicYear) filter.academicYear = academicYear;
  if (type) filter.type = type;
  if (status) filter.status = status;

  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .populate("createdBy", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Exam.countDocuments(filter),
  ]);

  return { exams, pagination: paginationResponse(total, page, limit) };
};

const getExamById = async (id) => {
  const exam = await Exam.findById(id).populate("createdBy", "firstName lastName");
  if (!exam) throw new ApiError(404, "Exam not found.");
  return exam;
};

const updateExam = async (id, data) => {
  const exam = await Exam.findById(id);
  if (!exam) throw new ApiError(404, "Exam not found.");

  if (exam.status === "results_declared") {
    throw new ApiError(400, "Cannot update an exam after results are declared.");
  }

  const updated = await Exam.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });

  logger.info(`✅ Exam updated: ${id}`);
  return updated;
};

const deleteExam = async (id) => {
  const exam = await Exam.findById(id);
  if (!exam) throw new ApiError(404, "Exam not found.");

  // Check if results already entered
  const resultsCount = await ExamResult.countDocuments({ exam: id });
  if (resultsCount > 0) {
    throw new ApiError(400, "Cannot delete exam with existing results.");
  }

  await Exam.findByIdAndDelete(id);
  logger.info(`🗑️ Exam deleted: ${id}`);
};

// ════════════════════════════════════════════════════════════
// EXAM RESULT SERVICES
// ════════════════════════════════════════════════════════════

const enterResult = async (examId, data, enteredBy) => {
  const exam = await Exam.findById(examId);
  if (!exam) throw new ApiError(404, "Exam not found.");

  if (exam.status === "cancelled") {
    throw new ApiError(400, "Cannot enter results for a cancelled exam.");
  }

  // Verify student exists
  const student = await Student.findById(data.student);
  if (!student) throw new ApiError(404, "Student not found.");

  // Check result not already entered
  const existing = await ExamResult.findOne({ exam: examId, student: data.student });
  if (existing) throw new ApiError(409, "Result already entered for this student.");

  // Validate subjects match exam subjects
  const examSubjects = exam.subjects.map((s) => s.subject);
  for (const sr of data.subjectResults) {
    if (!examSubjects.includes(sr.subject)) {
      throw new ApiError(400, `Subject '${sr.subject}' is not part of this exam.`);
    }
  }

  const result = await ExamResult.create({
    exam: examId,
    student: data.student,
    academicYear: exam.academicYear,
    subjectResults: data.subjectResults,
    teacherRemarks: data.teacherRemarks,
    enteredBy,
  });

  await result.populate([
    { path: "student", populate: { path: "user", select: "firstName lastName" } },
    { path: "exam", select: "name type class" },
    { path: "enteredBy", select: "firstName lastName" },
  ]);

  logger.info(`✅ Result entered: Student ${data.student} | Exam ${examId}`);
  return result;
};

const bulkEnterResults = async (examId, results, enteredBy) => {
  const exam = await Exam.findById(examId);
  if (!exam) throw new ApiError(404, "Exam not found.");

  const examSubjects = exam.subjects.map((s) => s.subject);
  const savedResults = [];
  const errors = [];

  for (const data of results) {
    try {
      // Validate subjects
      for (const sr of data.subjectResults) {
        if (!examSubjects.includes(sr.subject)) {
          throw new Error(`Subject '${sr.subject}' is not part of this exam.`);
        }
      }

      const existing = await ExamResult.findOne({
        exam: examId,
        student: data.student,
      });

      if (existing) {
        errors.push({ student: data.student, error: "Result already entered." });
        continue;
      }

      const result = await ExamResult.create({
        exam: examId,
        student: data.student,
        academicYear: exam.academicYear,
        subjectResults: data.subjectResults,
        teacherRemarks: data.teacherRemarks,
        enteredBy,
      });

      savedResults.push(result);
    } catch (err) {
      errors.push({ student: data.student, error: err.message });
    }
  }

  // Auto update exam status to completed
  if (exam.status === "upcoming" || exam.status === "ongoing") {
    await Exam.findByIdAndUpdate(examId, { status: "completed" });
  }

  logger.info(`✅ Bulk results entered: ${savedResults.length} saved, ${errors.length} failed`);
  return { saved: savedResults.length, errors };
};

const getExamResults = async (examId, query) => {
  const { page = 1, limit = 10, section, isPublished } = query;
  const { skip } = paginate(query, page, limit);

  const filter = { exam: examId };
  if (isPublished !== undefined) filter.isPublished = isPublished === "true";

  const [results, total] = await Promise.all([
    ExamResult.find(filter)
      .populate({
        path: "student",
        match: section ? { section: section.toUpperCase() } : {},
        populate: { path: "user", select: "firstName lastName" },
      })
      .populate("enteredBy", "firstName lastName")
      .sort({ percentage: -1 })  // highest first
      .skip(skip)
      .limit(Number(limit)),
    ExamResult.countDocuments(filter),
  ]);

  // Filter out null students (section filter)
  const filtered = section ? results.filter((r) => r.student !== null) : results;

  // Assign ranks
  filtered.forEach((r, index) => {
    r.rank = skip + index + 1;
  });

  return { results: filtered, pagination: paginationResponse(total, page, limit) };
};

const getStudentResult = async (examId, studentId) => {
  const result = await ExamResult.findOne({ exam: examId, student: studentId })
    .populate({ path: "student", populate: { path: "user", select: "firstName lastName" } })
    .populate("exam", "name type class gradingScale")
    .populate("enteredBy", "firstName lastName")
    .populate("verifiedBy", "firstName lastName");

  if (!result) throw new ApiError(404, "Result not found for this student.");

  // Check if result is published (for student role)
  return result;
};

const publishResults = async (examId, verifiedBy) => {
  const exam = await Exam.findById(examId);
  if (!exam) throw new ApiError(404, "Exam not found.");

  // Update all results for this exam to published
  const updateResult = await ExamResult.updateMany(
    { exam: examId },
    {
      isPublished: true,
      verifiedBy,
    }
  );

  // Update exam status
  await Exam.findByIdAndUpdate(examId, {
    status: "results_declared",
    resultDeclaredAt: new Date(),
  });

  logger.info(`✅ Results published for exam: ${examId} | ${updateResult.modifiedCount} results`);
  return { published: updateResult.modifiedCount };
};

const getStudentAllResults = async (studentId, query) => {
  const { academicYear } = query;

  const student = await Student.findById(studentId).populate("user", "firstName lastName");
  if (!student) throw new ApiError(404, "Student not found.");

  const filter = { student: studentId, isPublished: true };
  if (academicYear) filter.academicYear = academicYear;

  const results = await ExamResult.find(filter)
    .populate("exam", "name type class academicYear")
    .sort({ createdAt: -1 });

  // Summary stats
  const summary = {
    totalExams: results.length,
    passed: results.filter((r) => r.isPassed).length,
    failed: results.filter((r) => !r.isPassed).length,
    averagePercentage: results.length
      ? parseFloat(
          (results.reduce((s, r) => s + r.percentage, 0) / results.length).toFixed(2)
        )
      : 0,
    averageGradePoint: results.length
      ? parseFloat(
          (results.reduce((s, r) => s + r.gradePoint, 0) / results.length).toFixed(2)
        )
      : 0,
  };

  return { student, summary, results };
};

const getClassResultSummary = async (examId) => {
  const exam = await Exam.findById(examId);
  if (!exam) throw new ApiError(404, "Exam not found.");

  const results = await ExamResult.find({ exam: examId });

  if (results.length === 0) {
    return { exam, summary: { totalStudents: 0 } };
  }

  const summary = {
    totalStudents: results.length,
    passed: results.filter((r) => r.isPassed).length,
    failed: results.filter((r) => !r.isPassed).length,
    passPercentage: parseFloat(
      ((results.filter((r) => r.isPassed).length / results.length) * 100).toFixed(2)
    ),
    highestScore: Math.max(...results.map((r) => r.percentage)),
    lowestScore: Math.min(...results.map((r) => r.percentage)),
    averageScore: parseFloat(
      (results.reduce((s, r) => s + r.percentage, 0) / results.length).toFixed(2)
    ),
    gradeDistribution: results.reduce((acc, r) => {
      acc[r.grade] = (acc[r.grade] || 0) + 1;
      return acc;
    }, {}),
  };

  return { exam, summary };
};

module.exports = {
  createExam,
  getAllExams,
  getExamById,
  updateExam,
  deleteExam,
  enterResult,
  bulkEnterResults,
  getExamResults,
  getStudentResult,
  publishResults,
  getStudentAllResults,
  getClassResultSummary,
};