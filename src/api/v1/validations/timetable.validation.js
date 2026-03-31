const Joi = require("joi");

const periodSchema = Joi.object({
  periodNumber: Joi.number().min(1).required(),
  startTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({ "string.pattern.base": "Start time must be in HH:MM format" }),
  endTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({ "string.pattern.base": "End time must be in HH:MM format" }),
  subject: Joi.string().trim().optional().allow("", null),
  teacher: Joi.string().hex().length(24).optional().allow(null),
  type: Joi.string()
    .valid("class", "break", "lunch", "free", "activity")
    .default("class"),
  room: Joi.string().trim().optional().allow("", null),
});

const dayScheduleSchema = Joi.object({
  day: Joi.string()
    .valid("monday","tuesday","wednesday","thursday","friday","saturday")
    .required(),
  isHoliday: Joi.boolean().default(false),
  holidayReason: Joi.string().optional().allow("", null),
  periods: Joi.array().items(periodSchema).when("isHoliday", {
    is: false,
    then: Joi.array().min(1).required(),
    otherwise: Joi.array().optional(),
  }),
});

const createTimetableSchema = Joi.object({
  class: Joi.string().trim().required(),
  section: Joi.string().trim().required(),
  academicYear: Joi.string()
    .pattern(/^\d{4}-\d{4}$/)
    .required()
    .messages({ "string.pattern.base": "Academic year format must be YYYY-YYYY" }),
  schedule: Joi.array().items(dayScheduleSchema).min(1).required().messages({
    "array.min": "At least one day schedule is required",
  }),
  effectiveFrom: Joi.date().required(),
  effectiveTo: Joi.date().optional().allow(null),
});

const updateTimetableSchema = Joi.object({
  schedule: Joi.array().items(dayScheduleSchema).min(1).optional(),
  effectiveFrom: Joi.date().optional(),
  effectiveTo: Joi.date().optional().allow(null),
  isActive: Joi.boolean().optional(),
});

const updateDaySchema = Joi.object({
  day: Joi.string()
    .valid("monday","tuesday","wednesday","thursday","friday","saturday")
    .required(),
  isHoliday: Joi.boolean().optional(),
  holidayReason: Joi.string().optional().allow("", null),
  periods: Joi.array().items(periodSchema).min(1).optional(),
});

module.exports = {
  createTimetableSchema,
  updateTimetableSchema,
  updateDaySchema,
};