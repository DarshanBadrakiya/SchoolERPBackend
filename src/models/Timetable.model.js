const mongoose = require("mongoose");

const periodSchema = new mongoose.Schema({
  periodNumber: {
    type: Number,
    required: true,
    min: 1,
  },
  startTime: {
    type: String,
    required: true,
    // e.g. "09:00"
  },
  endTime: {
    type: String,
    required: true,
    // e.g. "09:45"
  },
  subject: {
    type: String,
    trim: true,
    default: null,    // null = free period / break
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Teacher",
    default: null,
  },
  type: {
    type: String,
    enum: ["class", "break", "lunch", "free", "activity"],
    default: "class",
  },
  room: {
    type: String,
    trim: true,
    default: null,    // e.g. "Room 101", "Lab 2"
  },
});

const dayScheduleSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
    required: true,
  },
  isHoliday: {
    type: Boolean,
    default: false,
  },
  holidayReason: {
    type: String,
    trim: true,
    default: null,
  },
  periods: [periodSchema],
});

const timetableSchema = new mongoose.Schema(
  {
    // ── Who this belongs to ──────────────────────────────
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
    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
      trim: true,
    },

    // ── Schedule ─────────────────────────────────────────
    schedule: {
      type: [dayScheduleSchema],
      required: true,
      validate: {
        validator: (v) => v.length > 0,
        message: "At least one day schedule is required",
      },
    },

    // ── Meta ─────────────────────────────────────────────
    effectiveFrom: {
      type: Date,
      required: true,
    },
    effectiveTo: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // ── Audit ────────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ───────────────────────────────────────────────
timetableSchema.index({ class: 1, section: 1, academicYear: 1, isActive: 1 });
timetableSchema.index({ "schedule.periods.teacher": 1 });

const Timetable = mongoose.model("Timetable", timetableSchema);
module.exports = Timetable;