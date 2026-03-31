const mongoose = require("mongoose");

const academicYearSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Academic year name is required"],
      unique: true,
      trim: true,
      // e.g. "2024-2025"
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },

    // ── Terms/Semesters ───────────────────────────────────
    terms: [
      {
        name: {
          type: String,
          trim: true,
          // e.g. "Term 1", "First Semester"
        },
        startDate: { type: Date },
        endDate: { type: Date },
      },
    ],

    // ── Holidays ──────────────────────────────────────────
    holidays: [
      {
        name: { type: String, trim: true },
        date: { type: Date },
        type: {
          type: String,
          enum: ["national", "regional", "school", "other"],
          default: "school",
        },
      },
    ],

    // ── Status ────────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: false,
      // Only ONE academic year can be active at a time
    },
    status: {
      type: String,
      enum: ["upcoming", "active", "completed"],
      default: "upcoming",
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
academicYearSchema.index({ name: 1 });
academicYearSchema.index({ isActive: 1 });
academicYearSchema.index({ status: 1 });

// ── Validate end date after start date ────────────────────
academicYearSchema.pre("save", function (next) {
  if (this.endDate <= this.startDate) {
    throw new Error("End date must be after start date.");
  }
  next();
});

const AcademicYear = mongoose.model("AcademicYear", academicYearSchema);
module.exports = AcademicYear;