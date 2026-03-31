const logger = require("../config/logger.config");

const errorHandler = (err, req, res, next) => {
  let { statusCode = 500, message, errors } = err;

  logger.error(
    `${statusCode} - ${message} | reqId: ${req.requestId} | ${req.method} ${req.originalUrl}`
  );

  if (process.env.NODE_ENV === "production" && statusCode === 500) {
    message = "Internal Server Error";
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: errors || [],
    requestId: req.requestId,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
};

module.exports = { errorHandler };