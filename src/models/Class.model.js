const mongoose = require("mongoose");

const sectionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    // e.g. "A", "B", "C"
  },
  capacity: {
    type: Number,
    default: 40,
    min: 1,
  },
  classTeacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Teacher",
    default: null,
  },
  room: {
    type: String,
    trim: true,
    default: null,
  },
});

const classSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Class name is required"],
      trim: true,
      // e.g. "1", "2", ... "12", "LKG", "UKG"
    },
    displayName: {
      type: String,
      trim: true,
      // e.g. "Class 1", "Grade 10"
    },
    academicYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      required: true,
    },
    orderIndex: {
      type: Number,
      default: 0,
      // for sorting: LKG=0, UKG=1, Class1=2...
    },

    // ── Sections ──────────────────────────────────────────
    sections: {
      type: [sectionSchema],
      default: [],
    },

    // ── Subjects offered in this class ────────────────────
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
      },
    ],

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
classSchema.index({ name: 1, academicYear: 1 }, { unique: true });
classSchema.index({ academicYear: 1 });
classSchema.index({ isActive: 1 });

const Class = mongoose.model("Class", classSchema);
module.exports = Class;