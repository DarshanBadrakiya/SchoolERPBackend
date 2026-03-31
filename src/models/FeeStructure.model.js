const mongoose = require("mongoose");

const feeComponentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Fee component name is required"],
    trim: true,
    // e.g. "Tuition Fee", "Lab Fee", "Bus Fee", "Library Fee"
  },
  amount: {
    type: Number,
    required: [true, "Amount is required"],
    min: [0, "Amount cannot be negative"],
  },
  isOptional: {
    type: Boolean,
    default: false, // optional fees like bus, hostel
  },
  description: {
    type: String,
    trim: true,
    default: null,
  },
});

const feeStructureSchema = new mongoose.Schema(
  {
    // ── Who this applies to ──────────────────────────────
    name: {
      type: String,
      required: [true, "Fee structure name is required"],
      trim: true,
      // e.g. "Class 10 Annual Fee 2024-2025"
    },
    class: {
      type: String,
      required: [true, "Class is required"],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
      trim: true,
    },

    // ── Fee Components ───────────────────────────────────
    components: {
      type: [feeComponentSchema],
      required: true,
      validate: {
        validator: (v) => v.length > 0,
        message: "At least one fee component is required",
      },
    },

    // ── Payment Schedule ─────────────────────────────────
    frequency: {
      type: String,
      enum: ["monthly", "quarterly", "half_yearly", "annually", "one_time"],
      default: "annually",
    },
    dueDay: {
      type: Number,  // day of month payment is due e.g. 10
      min: 1,
      max: 31,
      default: 10,
    },
    lateFinePerDay: {
      type: Number,
      default: 0,    // fine per day after due date
      min: 0,
    },

    // ── Totals (auto-calculated) ─────────────────────────
    totalAmount: {
      type: Number,
      default: 0,
    },

    // ── Status ───────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
    },

    // ── Audit ────────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
feeStructureSchema.index({ class: 1, academicYear: 1 });
feeStructureSchema.index({ isActive: 1 });

// ── Pre-save: calculate total ─────────────────────────────
feeStructureSchema.pre("save", function (next) {
  this.totalAmount = this.components.reduce((sum, c) => sum + c.amount, 0);
  next();
});

const FeeStructure = mongoose.model("FeeStructure", feeStructureSchema);
module.exports = FeeStructure;