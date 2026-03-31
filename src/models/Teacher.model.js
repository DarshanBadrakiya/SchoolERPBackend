const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    // ── Link to User account ─────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // ── Employment Info ──────────────────────────────────
    employeeId: {
      type: String,
      required: [true, "Employee ID is required"],
      unique: true,
      trim: true,
    },
    joiningDate: {
      type: Date,
      required: [true, "Joining date is required"],
    },
    employmentType: {
      type: String,
      enum: ["full_time", "part_time", "contract", "substitute"],
      default: "full_time",
    },
    department: {
      type: String,
      trim: true,
    },

    // ── Academic Info ────────────────────────────────────
    subjects: [
      {
        type: String,
        trim: true,
      },
    ],
    classesAssigned: [
      {
        class: { type: String, trim: true },
        section: { type: String, trim: true, uppercase: true },
      },
    ],
    isClassTeacher: {
      type: Boolean,
      default: false,
    },
    classTeacherOf: {
      class: { type: String, trim: true, default: null },
      section: { type: String, trim: true, default: null },
    },

    // ── Qualifications ───────────────────────────────────
    qualifications: [
      {
        degree: { type: String, trim: true },      // e.g. "B.Ed", "M.Sc"
        institution: { type: String, trim: true },
        passingYear: { type: String, trim: true },
        grade: { type: String, trim: true },
      },
    ],
    experience: {
      type: Number,   // years of experience
      default: 0,
      min: 0,
    },

    // ── Salary Info ──────────────────────────────────────
    salary: {
      basic: { type: Number, default: 0 },
      allowances: { type: Number, default: 0 },
      deductions: { type: Number, default: 0 },
    },
    bankDetails: {
      accountNumber: { type: String, trim: true, select: false },
      bankName: { type: String, trim: true },
      ifscCode: { type: String, trim: true },
      accountHolderName: { type: String, trim: true },
    },

    // ── Emergency Contact ────────────────────────────────
    emergencyContact: {
      name: { type: String, trim: true },
      relation: { type: String, trim: true },
      phone: { type: String, trim: true },
    },

    // ── Documents ────────────────────────────────────────
    documents: [
      {
        name: { type: String, trim: true },
        url: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Status ───────────────────────────────────────────
    status: {
      type: String,
      enum: ["active", "inactive", "on_leave", "resigned", "terminated"],
      default: "active",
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
teacherSchema.index({ employeeId: 1 });
teacherSchema.index({ status: 1 });
teacherSchema.index({ department: 1 });
teacherSchema.index({ subjects: 1 });

// ── Virtual: net salary ───────────────────────────────────
teacherSchema.virtual("salary.net").get(function () {
  return (
    (this.salary?.basic || 0) +
    (this.salary?.allowances || 0) -
    (this.salary?.deductions || 0)
  );
});

const Teacher = mongoose.model("Teacher", teacherSchema);
module.exports = Teacher;