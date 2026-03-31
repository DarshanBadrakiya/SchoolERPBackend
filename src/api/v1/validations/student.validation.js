const Joi = require("joi");

const parentSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    "any.required": "Parent name is required",
  }),
  relation: Joi.string().valid("father", "mother", "guardian").required(),
  phone: Joi.string()
    .pattern(/^[6-9]\d{9}$/)
    .optional()
    .messages({ "string.pattern.base": "Enter valid 10-digit phone number" }),
  email: Joi.string().email().optional(),
  occupation: Joi.string().optional(),
});

const createStudentSchema = Joi.object({
  // User account fields
  firstName: Joi.string().trim().min(2).max(50).required(),
  lastName: Joi.string().trim().min(2).max(50).required(),
  email: Joi.string().email().lowercase().required(),
  phone: Joi.string().pattern(/^[6-9]\d{9}$/).optional(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      "string.pattern.base":
        "Password must have uppercase, lowercase, number and special character",
    }),
  gender: Joi.string().valid("male", "female", "other").required(),
  dateOfBirth: Joi.date().max("now").required(),
  address: Joi.object({
    street: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    pincode: Joi.string().optional(),
    country: Joi.string().optional(),
  }).optional(),

  // Student profile fields
  admissionNumber: Joi.string().trim().required(),
  admissionDate: Joi.date().required(),
  class: Joi.string().trim().required(),
  section: Joi.string().trim().required(),
  rollNumber: Joi.string().trim().required(),
  academicYear: Joi.string()
    .pattern(/^\d{4}-\d{4}$/)
    .required()
    .messages({ "string.pattern.base": "Academic year format must be YYYY-YYYY" }),
  parents: Joi.array().items(parentSchema).min(1).required().messages({
    "array.min": "At least one parent/guardian is required",
  }),
  bloodGroup: Joi.string()
    .valid("A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-")
    .optional(),
  medicalConditions: Joi.array().items(Joi.string()).optional(),
  transportRequired: Joi.boolean().optional(),
  previousSchool: Joi.object({
    name: Joi.string().optional(),
    address: Joi.string().optional(),
    passingYear: Joi.string().optional(),
  }).optional(),
  remarks: Joi.string().optional(),
});

const updateStudentSchema = Joi.object({
  // User fields
  firstName: Joi.string().trim().min(2).max(50).optional(),
  lastName: Joi.string().trim().min(2).max(50).optional(),
  phone: Joi.string().pattern(/^[6-9]\d{9}$/).optional(),
  gender: Joi.string().valid("male", "female", "other").optional(),
  dateOfBirth: Joi.date().max("now").optional(),
  address: Joi.object({
    street: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    pincode: Joi.string().optional(),
    country: Joi.string().optional(),
  }).optional(),

  // Student fields
  class: Joi.string().trim().optional(),
  section: Joi.string().trim().optional(),
  rollNumber: Joi.string().trim().optional(),
  academicYear: Joi.string().pattern(/^\d{4}-\d{4}$/).optional(),
  bloodGroup: Joi.string()
    .valid("A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-")
    .optional(),
  medicalConditions: Joi.array().items(Joi.string()).optional(),
  transportRequired: Joi.boolean().optional(),
  status: Joi.string()
    .valid("active", "inactive", "transferred", "graduated")
    .optional(),
  remarks: Joi.string().optional(),
});

const studentQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10),
  search: Joi.string().optional(),        // search by name/admissionNumber
  class: Joi.string().optional(),
  section: Joi.string().optional(),
  academicYear: Joi.string().optional(),
  status: Joi.string()
    .valid("active", "inactive", "transferred", "graduated")
    .optional(),
  sortBy: Joi.string()
    .valid("firstName", "admissionNumber", "class", "createdAt")
    .default("createdAt"),
  sortOrder: Joi.string().valid("asc", "desc").default("desc"),
});

module.exports = {
  createStudentSchema,
  updateStudentSchema,
  studentQuerySchema,
};