const Joi = require("joi");

const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50).required().messages({
    "string.min": "First name must be at least 2 characters",
    "any.required": "First name is required",
  }),
  lastName: Joi.string().trim().min(2).max(50).required().messages({
    "any.required": "Last name is required",
  }),
  email: Joi.string().email().lowercase().required().messages({
    "string.email": "Please enter a valid email",
    "any.required": "Email is required",
  }),
  phone: Joi.string()
    .pattern(/^[6-9]\d{9}$/)
    .optional()
    .messages({
      "string.pattern.base": "Enter a valid 10-digit Indian phone number",
    }),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      "string.min": "Password must be at least 8 characters",
      "string.pattern.base":
        "Password must have uppercase, lowercase, number and special character",
      "any.required": "Password is required",
    }),
  role: Joi.string()
    .valid(
      "super_admin", "admin", "teacher",
      "student", "parent", "accountant",
      "librarian", "transport_manager"
    )
    .required()
    .messages({
      "any.only": "Invalid role provided",
      "any.required": "Role is required",
    }),
  gender: Joi.string().valid("male", "female", "other").optional(),
  dateOfBirth: Joi.date().max("now").optional(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required().messages({
    "string.email": "Please enter a valid email",
    "any.required": "Email is required",
  }),
  password: Joi.string().required().messages({
    "any.required": "Password is required",
  }),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().optional(), // optional because it can come from cookie too
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    "any.required": "Current password is required",
  }),
  newPassword: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      "string.min": "Password must be at least 8 characters",
      "string.pattern.base":
        "Password must have uppercase, lowercase, number and special character",
    }),
});
const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().lowercase().required().messages({
    "string.email":   "Please enter a valid email address",
    "any.required":   "Email is required",
  }),
});

const resetPasswordSchema = Joi.object({
  newPassword: Joi.string()
    .min(8)
    .required()
    .messages({
      "string.min":   "Password must be at least 8 characters",
      "any.required": "New password is required",
    }),
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema
};