const mongoose = require("mongoose");

const subjectScheduleSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  date: {
    type: Date,
    required: true,
  },
  startTime: {
    type: String,
    required: true,   // e.g. "10:00"
  },
  endTime: {
    type: String,
    required: true,   // e.g. "13:00"
  },
  totalMarks: {
    type: Number,
    required: true,
    min: 1,
  },
  passingMarks: {
    type: Number,
    required: true,
    min: 1,
  },
  room: {
    type: String,
    trim: true,
    default: null,
  },
});

const examSchema = new mongoose.Schema(
  {
    // ── Exam Identity ─────────────────────────────────────
    name: {
      type: String,
      required: [true, "Exam name is required"],
      trim: true,
      // e.g. "Unit Test 1", "Mid Term", "Final Exam"
    },
    type: {
      type: String,
      enum: [
        "unit_test",
        "mid_term",
        "final",
        "pre_board",
        "board",
        "internal",
        "practical",
      ],
      required: true,
    },

    // ── Scope ─────────────────────────────────────────────
    class: {
      type: String,
      required: true,
      trim: true,
    },
    sections: {
      type: [String],  // exam can be for multiple sections
      required: true,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
    },

    // ── Subject Schedule ──────────────────────────────────
    subjects: {
      type: [subjectScheduleSchema],
      required: true,
      validate: {
        validator: (v) => v.length > 0,
        message: "At least one subject is required",
      },
    },

    // ── Grading Scale ─────────────────────────────────────
    gradingScale: [
      {
        grade: { type: String, trim: true },   // "A+", "A", "B"...
        minPercentage: { type: Number },
        maxPercentage: { type: Number },
        gradePoint: { type: Number },          // for GPA calculation
        remark: { type: String, trim: true },  // "Outstanding", "Excellent"...
      },
    ],

    // ── Status ────────────────────────────────────────────
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "results_declared", "cancelled"],
      default: "upcoming",
    },
    resultDeclaredAt: {
      type: Date,
      default: null,
    },

    // ── Audit ─────────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
examSchema.index({ class: 1, academicYear: 1 });
examSchema.index({ status: 1 });
examSchema.index({ "subjects.date": 1 });

const Exam = mongoose.model("Exam", examSchema);
module.exports = Exam;