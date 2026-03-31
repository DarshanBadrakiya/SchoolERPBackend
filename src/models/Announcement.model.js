const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    // ── Content ───────────────────────────────────────────
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
    },
    type: {
      type: String,
      enum: [
        "general",
        "notice",
        "event",
        "holiday",
        "exam",
        "fee",
        "result",
        "emergency",
      ],
      default: "general",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },

    // ── Targeting ─────────────────────────────────────────
    targetAudience: {
      roles: {
        type: [String],
        enum: [
          "all",
          "admin",
          "teacher",
          "student",
          "parent",
          "accountant",
          "librarian",
          "transport_manager",
        ],
        default: ["all"],
      },
      classes: {
        type: [String],
        default: [],   // empty = all classes
      },
      sections: {
        type: [String],
        default: [],   // empty = all sections
      },
    },

    // ── Attachments ───────────────────────────────────────
    attachments: [
      {
        name: { type: String, trim: true },
        url: { type: String },
        type: { type: String, trim: true },  // pdf, image etc.
      },
    ],

    // ── Schedule ──────────────────────────────────────────
    publishAt: {
      type: Date,
      default: Date.now,   // can be scheduled for future
    },
    expiresAt: {
      type: Date,
      default: null,       // null = never expires
    },

    // ── Read tracking ─────────────────────────────────────
    readBy: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        readAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // ── Status ────────────────────────────────────────────
    isPublished: {
      type: Boolean,
      default: true,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },

    // ── Audit ─────────────────────────────────────────────
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
announcementSchema.index({ isPublished: 1, publishAt: 1 });
announcementSchema.index({ "targetAudience.roles": 1 });
announcementSchema.index({ "targetAudience.classes": 1 });
announcementSchema.index({ type: 1 });
announcementSchema.index({ priority: 1 });
announcementSchema.index({ isPinned: 1 });
announcementSchema.index({ expiresAt: 1 });

const Announcement = mongoose.model("Announcement", announcementSchema);
module.exports = Announcement;