const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Subject name is required"],
      trim: true,
      // e.g. "Mathematics", "Physics"
    },
    code: {
      type: String,
      required: [true, "Subject code is required"],
      trim: true,
      uppercase: true,
      // e.g. "MATH101", "PHY201"
    },
    description: {
      type: String,
      trim: true,
      default: null,
    },

    // ── Classification ────────────────────────────────────
    type: {
      type: String,
      enum: ["theory", "practical", "both"],
      default: "theory",
    },
    category: {
      type: String,
      enum: ["core", "elective", "language", "activity", "vocational"],
      default: "core",
    },
    isOptional: {
      type: Boolean,
      default: false,
    },

    // ── Class this subject belongs to ─────────────────────
    class: {
      type: String,
      required: true,
      trim: true,
    },
    academicYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      required: true,
    },

    // ── Teacher assignment ────────────────────────────────
    teachers: [
      {
        teacher: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Teacher",
        },
        section: {
          type: String,
          trim: true,
          uppercase: true,
          // null = teaches all sections
          default: null,
        },
      },
    ],

    // ── Marks Configuration ───────────────────────────────
    totalMarks: {
      type: Number,
      default: 100,
      min: 1,
    },
    passingMarks: {
      type: Number,
      default: 35,
      min: 1,
    },
    theoryMarks: {
      type: Number,
      default: null,
    },
    practicalMarks: {
      type: Number,
      default: null,
    },

    // ── Weekly periods ────────────────────────────────────
    periodsPerWeek: {
      type: Number,
      default: 5,
      min: 1,
    },

    // ── Status ────────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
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
subjectSchema.index({ code: 1, academicYear: 1 }, { unique: true });
subjectSchema.index({ class: 1, academicYear: 1 });
subjectSchema.index({ isActive: 1 });

const Subject = mongoose.model("Subject", subjectSchema);
module.exports = Subject;