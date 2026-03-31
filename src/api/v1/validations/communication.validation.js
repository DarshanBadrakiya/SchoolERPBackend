const Joi = require("joi");

// ── Announcement ──────────────────────────────────────────
const createAnnouncementSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required().messages({
    "any.required": "Title is required",
    "string.min": "Title must be at least 3 characters",
  }),
  content: Joi.string().trim().min(10).required().messages({
    "any.required": "Content is required",
    "string.min": "Content must be at least 10 characters",
  }),
  type: Joi.string()
    .valid("general","notice","event","holiday","exam","fee","result","emergency")
    .default("general"),
  priority: Joi.string()
    .valid("low", "medium", "high", "urgent")
    .default("medium"),
  targetAudience: Joi.object({
    roles: Joi.array()
      .items(
        Joi.string().valid(
          "all","admin","teacher","student",
          "parent","accountant","librarian","transport_manager"
        )
      )
      .default(["all"]),
    classes: Joi.array().items(Joi.string()).optional().default([]),
    sections: Joi.array().items(Joi.string()).optional().default([]),
  }).optional(),
  publishAt: Joi.date().optional(),
  expiresAt: Joi.date().optional().allow(null),
  isPublished: Joi.boolean().default(true),
  isPinned: Joi.boolean().default(false),
});

const updateAnnouncementSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).optional(),
  content: Joi.string().trim().min(10).optional(),
  type: Joi.string()
    .valid("general","notice","event","holiday","exam","fee","result","emergency")
    .optional(),
  priority: Joi.string()
    .valid("low", "medium", "high", "urgent")
    .optional(),
  targetAudience: Joi.object({
    roles: Joi.array().items(Joi.string()).optional(),
    classes: Joi.array().items(Joi.string()).optional(),
    sections: Joi.array().items(Joi.string()).optional(),
  }).optional(),
  publishAt: Joi.date().optional(),
  expiresAt: Joi.date().optional().allow(null),
  isPublished: Joi.boolean().optional(),
  isPinned: Joi.boolean().optional(),
});

const announcementQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10),
  type: Joi.string()
    .valid("general","notice","event","holiday","exam","fee","result","emergency")
    .optional(),
  priority: Joi.string()
    .valid("low", "medium", "high", "urgent")
    .optional(),
  class: Joi.string().optional(),
  isPublished: Joi.boolean().optional(),
  isPinned: Joi.boolean().optional(),
  search: Joi.string().optional(),
});

// ── Message ───────────────────────────────────────────────
const sendMessageSchema = Joi.object({
  recipients: Joi.array()
    .items(Joi.string().hex().length(24))
    .min(1)
    .required()
    .messages({
      "array.min": "At least one recipient is required",
      "any.required": "Recipients are required",
    }),
  subject: Joi.string().trim().min(2).max(200).required().messages({
    "any.required": "Subject is required",
  }),
  body: Joi.string().trim().min(1).required().messages({
    "any.required": "Message body is required",
  }),
  type: Joi.string().valid("direct", "group").default("direct"),
  parentMessage: Joi.string().hex().length(24).optional().allow(null),
});

const messageQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(20),
  type: Joi.string().valid("inbox", "sent").default("inbox"),
  isRead: Joi.boolean().optional(),
  search: Joi.string().optional(),
});

module.exports = {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  announcementQuerySchema,
  sendMessageSchema,
  messageQuerySchema,
};