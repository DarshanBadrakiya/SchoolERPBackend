const mongoose = require("mongoose");

const attendanceRecordSchema = new mongoose.Schema(
  {
    // ── Class Info ───────────────────────────────────────
    class: {
      type: String,
      required: [true, "Class is required"],
      trim: true,
    },
    section: {
      type: String,
      required: [true, "Section is required"],
      trim: true,
      uppercase: true,
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
    },
    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
      trim: true,
    },
    subject: {
      type: String,
      trim: true,
      default: null, // null = general attendance, string = subject-wise
    },
    type: {
      type: String,
      enum: ["general", "subject_wise"],
      default: "general",
    },

    // ── Marked By ────────────────────────────────────────
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },

    // ── Per Student Records ──────────────────────────────
    records: [
      {
        student: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Student",
          required: true,
        },
        status: {
          type: String,
          enum: ["present", "absent", "late", "half_day", "holiday", "excused"],
          required: true,
          default: "present",
        },
        remark: {
          type: String,
          trim: true,
          default: null,
        },
      },
    ],

    // ── Summary (auto-calculated) ─────────────────────────
    summary: {
      total: { type: Number, default: 0 },
      present: { type: Number, default: 0 },
      absent: { type: Number, default: 0 },
      late: { type: Number, default: 0 },
      halfDay: { type: Number, default: 0 },
      excused: { type: Number, default: 0 },
    },

    // ── Edit History ─────────────────────────────────────
    isEdited: { type: Boolean, default: false },
    editedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
attendanceRecordSchema.index({ class: 1, section: 1, date: 1, subject: 1 }, { unique: true });
attendanceRecordSchema.index({ date: 1 });
attendanceRecordSchema.index({ academicYear: 1 });
attendanceRecordSchema.index({ markedBy: 1 });
attendanceRecordSchema.index({ "records.student": 1 });

// ── Pre-save: auto calculate summary ─────────────────────
attendanceRecordSchema.pre("save", function (next) {
  const counts = {
    total: this.records.length,
    present: 0,
    absent: 0,
    late: 0,
    halfDay: 0,
    excused: 0,
  };

  this.records.forEach((r) => {
    if (r.status === "present") counts.present++;
    else if (r.status === "absent") counts.absent++;
    else if (r.status === "late") counts.late++;
    else if (r.status === "half_day") counts.halfDay++;
    else if (r.status === "excused") counts.excused++;
  });

  this.summary = counts;
  next();
});

const Attendance = mongoose.model("Attendance", attendanceRecordSchema);
module.exports = Attendance;