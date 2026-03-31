const { randomUUID } = require("crypto"); // ← Node built-in, no package needed
const logger = require("../config/logger.config");

const requestLogger = (req, res, next) => {
  req.requestId = randomUUID(); // ← replaces uuidv4()

  const startTime = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - startTime;
    const logLevel = res.statusCode >= 400 ? "warn" : "info";

    logger[logLevel](
      `[${req.method}] ${req.originalUrl} → ${res.statusCode} (${duration}ms) | reqId: ${req.requestId}`
    );
  });

  next();
};

module.exports = { requestLogger };