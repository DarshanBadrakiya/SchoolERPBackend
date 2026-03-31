const ApiError = require("../utils/ApiError");

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, {
    abortEarly: false,  // collect ALL errors, not just first one
    stripUnknown: true, // remove fields not in schema
  });

  if (error) {
    const errors = error.details.map((d) => d.message);
    throw new ApiError(422, "Validation failed", errors);
  }

  next();
};

module.exports = { validate };