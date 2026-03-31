const Joi = require("joi");

const qualificationSchema = Joi.object({
  degree: Joi.string().trim().required(),
  institution: Joi.string().trim().required(),
  passingYear: Joi.string().trim().optional(),
  grade: Joi.string().trim().optional(),
});

const classAssignedSchema = Joi.object({
  class: Joi.string().trim().required(),
  section: Joi.string().trim().required(),
});

const createTeacherSchema = Joi.object({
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

  // Teacher profile fields
  employeeId: Joi.string().trim().required().messages({
    "any.required": "Employee ID is required",
  }),
  joiningDate: Joi.date().required(),
  employmentType: Joi.string()
    .valid("full_time", "part_time", "contract", "substitute")
    .default("full_time"),
  department: Joi.string().trim().optional(),
  subjects: Joi.array().items(Joi.string().trim()).min(1).required().messages({
    "array.min": "At least one subject is required",
  }),
  classesAssigned: Joi.array().items(classAssignedSchema).optional(),
  isClassTeacher: Joi.boolean().optional(),
  classTeacherOf: Joi.object({
    class: Joi.string().optional(),
    section: Joi.string().optional(),
  }).optional(),
  qualifications: Joi.array().items(qualificationSchema).optional(),
  experience: Joi.number().min(0).optional(),
  salary: Joi.object({
    basic: Joi.number().min(0).optional(),
    allowances: Joi.number().min(0).optional(),
    deductions: Joi.number().min(0).optional(),
  }).optional(),
  emergencyContact: Joi.object({
    name: Joi.string().optional(),
    relation: Joi.string().optional(),
    phone: Joi.string().optional(),
  }).optional(),
  remarks: Joi.string().optional(),
});

const updateTeacherSchema = Joi.object({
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

  // Teacher fields
  department: Joi.string().trim().optional(),
  subjects: Joi.array().items(Joi.string().trim()).optional(),
  classesAssigned: Joi.array().items(classAssignedSchema).optional(),
  isClassTeacher: Joi.boolean().optional(),
  classTeacherOf: Joi.object({
    class: Joi.string().optional(),
    section: Joi.string().optional(),
  }).optional(),
  qualifications: Joi.array().items(qualificationSchema).optional(),
  experience: Joi.number().min(0).optional(),
  employmentType: Joi.string()
    .valid("full_time", "part_time", "contract", "substitute")
    .optional(),
  salary: Joi.object({
    basic: Joi.number().min(0).optional(),
    allowances: Joi.number().min(0).optional(),
    deductions: Joi.number().min(0).optional(),
  }).optional(),
  emergencyContact: Joi.object({
    name: Joi.string().optional(),
    relation: Joi.string().optional(),
    phone: Joi.string().optional(),
  }).optional(),
  status: Joi.string()
    .valid("active", "inactive", "on_leave", "resigned", "terminated")
    .optional(),
  remarks: Joi.string().optional(),
});

const teacherQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10),
  search: Joi.string().optional(),
  department: Joi.string().optional(),
  subject: Joi.string().optional(),
  employmentType: Joi.string()
    .valid("full_time", "part_time", "contract", "substitute")
    .optional(),
  status: Joi.string()
    .valid("active", "inactive", "on_leave", "resigned", "terminated")
    .optional(),
  sortBy: Joi.string()
    .valid("firstName", "employeeId", "joiningDate", "createdAt")
    .default("createdAt"),
  sortOrder: Joi.string().valid("asc", "desc").default("desc"),
});

module.exports = {
  createTeacherSchema,
  updateTeacherSchema,
  teacherQuerySchema,
};