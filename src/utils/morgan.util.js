const morgan = require("morgan");
const logger = require("../config/logger.config");

const stream = {
  write: (message) => logger.http(message.trim()),
};

const skip = (req) => req.originalUrl === "/health";

const morganMiddleware = morgan(
  process.env.NODE_ENV === "production" ? "combined" : "dev",
  { stream, skip }
);

module.exports = morganMiddleware;