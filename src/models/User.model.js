const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { ROLES } = require("../constants/roles");

const userSchema = new mongoose.Schema(
  {
    // ── Identity ────────────────────────────────────────
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    phone: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // never returned in queries by default
    },

    // ── RBAC ────────────────────────────────────────────
    role: {
      type: String,
      enum: Object.values(ROLES),
      required: [true, "Role is required"],
    },
    // Extra permissions on top of role (optional per-user)
    extraPermissions: {
      type: [String],
      default: [],
    },
    // Revoked permissions from role (optional per-user)
    revokedPermissions: {
      type: [String],
      default: [],
    },

    // ── Status ──────────────────────────────────────────
    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // ── Profile ─────────────────────────────────────────
    avatar: {
      type: String, // Cloudinary URL
      default: null,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    dateOfBirth: {
      type: Date,
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: "India" },
    },

    // ── Auth Tokens ─────────────────────────────────────
    refreshToken: {
      type: String,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpiry: {
      type: Date,
      select: false,
    },

    // ── Audit ────────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // adds createdAt, updatedAt automatically
  }
);

// ── Indexes for fast queries ──────────────────────────────
userSchema.index({ email: 1 });

// ── Virtual: fullName ─────────────────────────────────────
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// ── Pre-save: hash password before saving ─────────────────
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next(); // only hash if changed
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Method: compare password on login ────────────────────
userSchema.methods.isPasswordCorrect = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// ── Method: get all effective permissions ────────────────
userSchema.methods.getPermissions = function () {
  const { PERMISSIONS } = require("../constants/roles");
  const base = PERMISSIONS[this.role] || [];
  if (base.includes("*")) return ["*"];

  const effective = new Set([...base, ...this.extraPermissions]);
  this.revokedPermissions.forEach((p) => effective.delete(p));
  return [...effective];
};

// ── Method: check single permission ──────────────────────
userSchema.methods.can = function (permission) {
  const permissions = this.getPermissions();
  if (permissions.includes("*")) return true;
  return permissions.includes(permission);
};

const User = mongoose.model("User", userSchema);
module.exports = User;