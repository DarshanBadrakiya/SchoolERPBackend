const mongoose = require("mongoose");

const installmentSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  paymentDate: {
    type: Date,
    required: true,
    default: Date.now,
  },
  paymentMode: {
    type: String,
    enum: ["cash", "cheque", "online", "upi", "bank_transfer", "dd"],
    required: true,
  },
  transactionId: {
    type: String,
    trim: true,
    default: null,   // for online payments
  },
  receiptNumber: {
    type: String,
    trim: true,
  },
  collectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  remarks: {
    type: String,
    trim: true,
    default: null,
  },
});

const feePaymentSchema = new mongoose.Schema(
  {
    // ── Links ─────────────────────────────────────────────
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    feeStructure: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeeStructure",
      required: true,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
    },

    // ── Fee Breakdown ────────────────────────────────────
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      amount: { type: Number, default: 0 },
      reason: { type: String, trim: true, default: null },
      approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },
    lateFine: {
      type: Number,
      default: 0,
      min: 0,
    },
    netAmount: {
      type: Number,   // totalAmount - discount + lateFine
      required: true,
    },

    // ── Payment Tracking ─────────────────────────────────
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    dueAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    installments: [installmentSchema],

    // ── Status ───────────────────────────────────────────
    status: {
      type: String,
      enum: ["pending", "partial", "paid", "overdue", "waived"],
      default: "pending",
    },
    dueDate: {
      type: Date,
      required: true,
    },

    // ── Remarks ──────────────────────────────────────────
    remarks: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
feePaymentSchema.index({ student: 1, academicYear: 1 });
feePaymentSchema.index({ status: 1 });
feePaymentSchema.index({ dueDate: 1 });
feePaymentSchema.index({ student: 1, feeStructure: 1 }, { unique: true });

// ── Pre-save: update paidAmount, dueAmount, status ────────
feePaymentSchema.pre("save", function (next) {
  // Sum all installment payments
  this.paidAmount = this.installments.reduce((sum, i) => sum + i.amount, 0);

  // Recalculate net amount
  this.netAmount = this.totalAmount - this.discount.amount + this.lateFine;

  // Recalculate due
  this.dueAmount = Math.max(0, this.netAmount - this.paidAmount);

  // Auto-update status
  if (this.dueAmount === 0) {
    this.status = "paid";
  } else if (this.paidAmount > 0) {
    this.status = "partial";
  } else if (new Date() > this.dueDate) {
    this.status = "overdue";
  } else {
    this.status = "pending";
  }

  next();
});

const FeePayment = mongoose.model("FeePayment", feePaymentSchema);
module.exports = FeePayment;