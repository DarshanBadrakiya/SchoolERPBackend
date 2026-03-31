const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    // ── Participants ──────────────────────────────────────
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recipients: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        isRead: {
          type: Boolean,
          default: false,
        },
        readAt: {
          type: Date,
          default: null,
        },
        isDeleted: {
          type: Boolean,
          default: false,  // soft delete per recipient
        },
      },
    ],

    // ── Content ───────────────────────────────────────────
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
    },
    body: {
      type: String,
      required: [true, "Message body is required"],
      trim: true,
    },
    type: {
      type: String,
      enum: ["direct", "group", "system"],
      default: "direct",
    },

    // ── Thread support ────────────────────────────────────
    parentMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,   // null = original message
    },
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,   // points to original message in thread
    },

    // ── Attachments ───────────────────────────────────────
    attachments: [
      {
        name: { type: String, trim: true },
        url: { type: String },
        type: { type: String, trim: true },
      },
    ],

    // ── Sender delete ─────────────────────────────────────
    isDeletedBySender: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ "recipients.user": 1, createdAt: -1 });
messageSchema.index({ threadId: 1 });
messageSchema.index({ "recipients.isRead": 1 });

const Message = mongoose.model("Message", messageSchema);
module.exports = Message;