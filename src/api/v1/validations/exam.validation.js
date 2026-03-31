const Joi = require("joi");

const subjectScheduleSchema = Joi.object({
  subject: Joi.string().trim().required(),
  date: Joi.date().required(),
  startTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({ "string.pattern.base": "Use HH:MM format" }),
  endTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  totalMarks: Joi.number().min(1).required(),
  passingMarks: Joi.number().min(1).required(),
  room: Joi.string().optional().allow("", null),
});

const gradingScaleSchema = Joi.object({
  grade: Joi.string().required(),
  minPercentage: Joi.number().min(0).max(100).required(),
  maxPercentage: Joi.number().min(0).max(100).required(),
  gradePoint: Joi.number().min(0).required(),
  remark: Joi.string().optional(),
});

const createExamSchema = Joi.object({
  name: Joi.string().trim().required(),
  type: Joi.string()
    .valid("unit_test","mid_term","final","pre_board","board","internal","practical")
    .required(),
  class: Joi.string().trim().required(),
  sections: Joi.array().items(Joi.string().trim()).min(1).required(),
  academicYear: Joi.string().pattern(/^\d{4}-\d{4}$/).required(),
  subjects: Joi.array().items(subjectScheduleSchema).min(1).required(),
  gradingScale: Joi.array().items(gradingScaleSchema).optional(),
});

const updateExamSchema = Joi.object({
  name: Joi.string().trim().optional(),
  subjects: Joi.array().items(subjectScheduleSchema).min(1).optional(),
  status: Joi.string()
    .valid("upcoming","ongoing","completed","results_declared","cancelled")
    .optional(),
  gradingScale: Joi.array().items(gradingScaleSchema).optional(),
});

const subjectResultSchema = Joi.object({
  subject: Joi.string().trim().required(),
  marksObtained: Joi.number().min(0).required(),
  totalMarks: Joi.number().min(1).required(),
  passingMarks: Joi.number().min(1).required(),
  isAbsent: Joi.boolean().default(false),
  remarks: Joi.string().optional().allow("", null),
});

const enterResultSchema = Joi.object({
  student: Joi.string().hex().length(24).required(),
  subjectResults: Joi.array().items(subjectResultSchema).min(1).required(),
  teacherRemarks: Joi.string().optional().allow("", null),
});

const bulkEnterResultSchema = Joi.object({
  results: Joi.array().items(enterResultSchema).min(1).required().messages({
    "array.min": "At least one result is required",
  }),
});

const examQuerySchema = Joi.object({
  class: Joi.string().optional(),
  academicYear: Joi.string().optional(),
  type: Joi.string()
    .valid("unit_test","mid_term","final","pre_board","board","internal","practical")
    .optional(),
  status: Joi.string()
    .valid("upcoming","ongoing","completed","results_declared","cancelled")
    .optional(),
});

module.exports = {
  createExamSchema,
  updateExamSchema,
  enterResultSchema,
  bulkEnterResultSchema,
  examQuerySchema,
};