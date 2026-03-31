const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    // ── Link to User account ─────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // ── Admission Info ───────────────────────────────────
    admissionNumber: {
      type: String,
      required: [true, "Admission number is required"],
      unique: true,
      trim: true,
    },
    admissionDate: {
      type: Date,
      required: [true, "Admission date is required"],
    },

    // ── Academic Info ────────────────────────────────────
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
    rollNumber: {
      type: String,
      required: [true, "Roll number is required"],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
      trim: true, // e.g. "2024-2025"
    },

    // ── Parent/Guardian Info ─────────────────────────────
    parents: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
        name: { type: String, required: true, trim: true },
        relation: {
          type: String,
          enum: ["father", "mother", "guardian"],
          required: true,
        },
        phone: { type: String, trim: true },
        email: { type: String, trim: true, lowercase: true },
        occupation: { type: String, trim: true },
      },
    ],

    // ── Medical Info ─────────────────────────────────────
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"],
    },
    medicalConditions: {
      type: [String],
      default: [],
    },

    // ── Transport ────────────────────────────────────────
    transportRequired: {
      type: Boolean,
      default: false,
    },
    busRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transport",
      default: null,
    },

    // ── Status ───────────────────────────────────────────
    status: {
      type: String,
      enum: ["active", "inactive", "transferred", "graduated"],
      default: "active",
    },

    // ── Documents ────────────────────────────────────────
    documents: [
      {
        name: { type: String, trim: true },   // e.g. "Birth Certificate"
        url: { type: String },                 // Cloudinary URL
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Previous School ──────────────────────────────────
    previousSchool: {
      name: { type: String, trim: true },
      address: { type: String, trim: true },
      passingYear: { type: String, trim: true },
    },

    // ── Remarks ──────────────────────────────────────────
    remarks: {
      type: String,
      trim: true,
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
studentSchema.index({ admissionNumber: 1 });
studentSchema.index({ class: 1, section: 1 });
studentSchema.index({ academicYear: 1 });
studentSchema.index({ status: 1 });

const Student = mongoose.model("Student", studentSchema);
module.exports = Student;