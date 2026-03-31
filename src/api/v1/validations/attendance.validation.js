const Joi = require("joi");

const studentRecordSchema = Joi.object({
  student: Joi.string().hex().length(24).required().messages({
    "any.required": "Student ID is required",
    "string.length": "Invalid student ID",
  }),
  status: Joi.string()
    .valid("present", "absent", "late", "half_day", "holiday", "excused")
    .required(),
  remark: Joi.string().optional().allow("", null),
});

const markAttendanceSchema = Joi.object({
  class: Joi.string().trim().required(),
  section: Joi.string().trim().required(),
  date: Joi.date().max("now").required().messages({
    "date.max": "Cannot mark attendance for a future date",
  }),
  academicYear: Joi.string().pattern(/^\d{4}-\d{4}$/).required().messages({
    "string.pattern.base": "Academic year format must be YYYY-YYYY",
  }),
  subject: Joi.string().trim().optional().allow("", null),
  type: Joi.string().valid("general", "subject_wise").default("general"),
  records: Joi.array().items(studentRecordSchema).min(1).required().messages({
    "array.min": "At least one student record is required",
    "any.required": "Attendance records are required",
  }),
});

const updateAttendanceSchema = Joi.object({
  records: Joi.array().items(studentRecordSchema).min(1).required().messages({
    "array.min": "At least one student record is required",
  }),
});

const attendanceQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10),
  class: Joi.string().optional(),
  section: Joi.string().optional(),
  date: Joi.date().optional(),
  fromDate: Joi.date().optional(),
  toDate: Joi.date().optional(),
  academicYear: Joi.string().optional(),
  subject: Joi.string().optional(),
  type: Joi.string().valid("general", "subject_wise").optional(),
});

const studentAttendanceQuerySchema = Joi.object({
  studentId: Joi.string().hex().length(24).optional(),
  fromDate: Joi.date().optional(),
  toDate: Joi.date().optional(),
  academicYear: Joi.string().optional(),
  subject: Joi.string().optional(),
});

module.exports = {
  markAttendanceSchema,
  updateAttendanceSchema,
  attendanceQuerySchema,
  studentAttendanceQuerySchema,
};  