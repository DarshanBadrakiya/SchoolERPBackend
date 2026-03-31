const Joi = require("joi");

// ── Academic Year ─────────────────────────────────────────
const termSchema = Joi.object({
  name: Joi.string().trim().required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().required(),
});

const holidaySchema = Joi.object({
  name: Joi.string().trim().required(),
  date: Joi.date().required(),
  type: Joi.string()
    .valid("national", "regional", "school", "other")
    .default("school"),
});

const createAcademicYearSchema = Joi.object({
  name: Joi.string()
    .pattern(/^\d{4}-\d{4}$/)
    .required()
    .messages({ "string.pattern.base": "Format must be YYYY-YYYY e.g. 2024-2025" }),
  startDate: Joi.date().required(),
  endDate: Joi.date().required(),
  terms: Joi.array().items(termSchema).optional(),
  holidays: Joi.array().items(holidaySchema).optional(),
});

const updateAcademicYearSchema = Joi.object({
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  terms: Joi.array().items(termSchema).optional(),
  holidays: Joi.array().items(holidaySchema).optional(),
  status: Joi.string().valid("upcoming", "active", "completed").optional(),
});

const addHolidaySchema = Joi.object({
  name: Joi.string().trim().required(),
  date: Joi.date().required(),
  type: Joi.string()
    .valid("national", "regional", "school", "other")
    .default("school"),
});

// ── Class ─────────────────────────────────────────────────
const sectionSchema = Joi.object({
  name: Joi.string().trim().uppercase().required(),
  capacity: Joi.number().min(1).default(40),
  classTeacher: Joi.string().hex().length(24).optional().allow(null),
  room: Joi.string().trim().optional().allow("", null),
});

const createClassSchema = Joi.object({
  name: Joi.string().trim().required(),
  displayName: Joi.string().trim().optional(),
  academicYear: Joi.string().hex().length(24).required(),
  orderIndex: Joi.number().optional(),
  sections: Joi.array().items(sectionSchema).optional(),
});

const updateClassSchema = Joi.object({
  name: Joi.string().trim().optional(),
  displayName: Joi.string().trim().optional(),
  orderIndex: Joi.number().optional(),
  isActive: Joi.boolean().optional(),
});

const addSectionSchema = Joi.object({
  name: Joi.string().trim().uppercase().required(),
  capacity: Joi.number().min(1).default(40),
  classTeacher: Joi.string().hex().length(24).optional().allow(null),
  room: Joi.string().trim().optional().allow("", null),
});

// ── Subject ───────────────────────────────────────────────
const teacherAssignSchema = Joi.object({
  teacher: Joi.string().hex().length(24).required(),
  section: Joi.string().trim().uppercase().optional().allow(null),
});

const createSubjectSchema = Joi.object({
  name: Joi.string().trim().required(),
  code: Joi.string().trim().uppercase().required(),
  description: Joi.string().optional().allow("", null),
  type: Joi.string().valid("theory", "practical", "both").default("theory"),
  category: Joi.string()
    .valid("core", "elective", "language", "activity", "vocational")
    .default("core"),
  isOptional: Joi.boolean().default(false),
  class: Joi.string().trim().required(),
  academicYear: Joi.string().hex().length(24).required(),
  teachers: Joi.array().items(teacherAssignSchema).optional(),
  totalMarks: Joi.number().min(1).default(100),
  passingMarks: Joi.number().min(1).default(35),
  theoryMarks: Joi.number().optional().allow(null),
  practicalMarks: Joi.number().optional().allow(null),
  periodsPerWeek: Joi.number().min(1).default(5),
});

const updateSubjectSchema = Joi.object({
  name: Joi.string().trim().optional(),
  description: Joi.string().optional().allow("", null),
  type: Joi.string().valid("theory", "practical", "both").optional(),
  category: Joi.string()
    .valid("core", "elective", "language", "activity", "vocational")
    .optional(),
  isOptional: Joi.boolean().optional(),
  teachers: Joi.array().items(teacherAssignSchema).optional(),
  totalMarks: Joi.number().min(1).optional(),
  passingMarks: Joi.number().min(1).optional(),
  theoryMarks: Joi.number().optional().allow(null),
  practicalMarks: Joi.number().optional().allow(null),
  periodsPerWeek: Joi.number().min(1).optional(),
  isActive: Joi.boolean().optional(),
});

module.exports = {
  createAcademicYearSchema,
  updateAcademicYearSchema,
  addHolidaySchema,
  createClassSchema,
  updateClassSchema,
  addSectionSchema,
  createSubjectSchema,
  updateSubjectSchema,
};