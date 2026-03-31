const mongoose = require("mongoose");

const subjectResultSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  marksObtained: {
    type: Number,
    required: true,
    min: 0,
  },
  totalMarks: {
    type: Number,
    required: true,
    min: 1,
  },
  passingMarks: {
    type: Number,
    required: true,
  },
  isAbsent: {
    type: Boolean,
    default: false,
  },
  isPassed: {
    type: Boolean,
    default: false,
  },
  percentage: {
    type: Number,
    default: 0,
  },
  grade: {
    type: String,
    trim: true,
    default: null,
  },
  gradePoint: {
    type: Number,
    default: 0,
  },
  remarks: {
    type: String,
    trim: true,
    default: null,
  },
});

const examResultSchema = new mongoose.Schema(
  {
    // ── Links ─────────────────────────────────────────────
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
    },

    // ── Subject-wise Results ──────────────────────────────
    subjectResults: {
      type: [subjectResultSchema],
      required: true,
    },

    // ── Overall Performance (auto-calculated) ─────────────
    totalMarksObtained: {
      type: Number,
      default: 0,
    },
    totalMaxMarks: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    grade: {
      type: String,
      trim: true,
      default: null,
    },
    gradePoint: {
      type: Number,
      default: 0,  // GPA
    },
    rank: {
      type: Number,
      default: null,  // rank in class
    },
    isPassed: {
      type: Boolean,
      default: false,
    },
    failedSubjects: {
      type: [String],
      default: [],
    },

    // ── Teacher remarks ───────────────────────────────────
    teacherRemarks: {
      type: String,
      trim: true,
      default: null,
    },

    // ── Status ────────────────────────────────────────────
    isPublished: {
      type: Boolean,
      default: false,   // students can only see after publish
    },

    // ── Audit ─────────────────────────────────────────────
    enteredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
examResultSchema.index({ exam: 1, student: 1 }, { unique: true });
examResultSchema.index({ student: 1, academicYear: 1 });
examResultSchema.index({ exam: 1, isPublished: 1 });

// ── Helper: calculate grade from grading scale ────────────
const calculateGrade = (percentage, gradingScale) => {
  if (!gradingScale || gradingScale.length === 0) {
    // Default grading scale
    if (percentage >= 90) return { grade: "A+", gradePoint: 10, remark: "Outstanding" };
    if (percentage >= 80) return { grade: "A",  gradePoint: 9,  remark: "Excellent" };
    if (percentage >= 70) return { grade: "B+", gradePoint: 8,  remark: "Very Good" };
    if (percentage >= 60) return { grade: "B",  gradePoint: 7,  remark: "Good" };
    if (percentage >= 50) return { grade: "C",  gradePoint: 6,  remark: "Average" };
    if (percentage >= 40) return { grade: "D",  gradePoint: 5,  remark: "Pass" };
    return { grade: "F", gradePoint: 0, remark: "Fail" };
  }

  const matched = gradingScale.find(
    (g) => percentage >= g.minPercentage && percentage <= g.maxPercentage
  );
  return matched || { grade: "F", gradePoint: 0 };
};

// ── Pre-save: auto calculate totals, grade, pass/fail ─────
examResultSchema.pre("save", async function (next) {
  let totalObtained = 0;
  let totalMax = 0;
  const failed = [];

  // Get exam for grading scale
  const Exam = require("./Exam.model");
  const exam = await Exam.findById(this.exam).select("gradingScale");

  // Calculate per subject
  this.subjectResults = this.subjectResults.map((sr) => {
    if (sr.isAbsent) {
      sr.marksObtained = 0;
      sr.isPassed = false;
      sr.percentage = 0;
      sr.grade = "AB";
      sr.gradePoint = 0;
    } else {
      sr.percentage = parseFloat(((sr.marksObtained / sr.totalMarks) * 100).toFixed(2));
      sr.isPassed = sr.marksObtained >= sr.passingMarks;

      const gradeInfo = calculateGrade(sr.percentage, exam?.gradingScale);
      sr.grade = gradeInfo.grade;
      sr.gradePoint = gradeInfo.gradePoint;
    }

    if (!sr.isPassed && !sr.isAbsent) failed.push(sr.subject);

    totalObtained += sr.marksObtained;
    totalMax += sr.totalMarks;
    return sr;
  });

  // Calculate overall
  this.totalMarksObtained = totalObtained;
  this.totalMaxMarks = totalMax;
  this.percentage = totalMax > 0
    ? parseFloat(((totalObtained / totalMax) * 100).toFixed(2))
    : 0;

  const overallGrade = calculateGrade(this.percentage, exam?.gradingScale);
  this.grade = overallGrade.grade;
  this.gradePoint = parseFloat(
    (this.subjectResults.reduce((s, r) => s + r.gradePoint, 0) / this.subjectResults.length).toFixed(2)
  );
  this.failedSubjects = failed;
  this.isPassed = failed.length === 0;

  next();
});

const ExamResult = mongoose.model("ExamResult", examResultSchema);
module.exports = ExamResult;