require("dotenv").config({ path: "./env/.env" });
const app = require("./src/app");
const connectDB = require("./src/config/db.config");
const logger = require("./src/config/logger.config");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV}]`);
  });

  process.on("SIGTERM", () => {
    logger.warn("SIGTERM received. Shutting down gracefully...");
    server.close(() => process.exit(0));
  });

  process.on("unhandledRejection", (err) => {
    logger.error(`Unhandled Rejection: ${err.message}`);
    server.close(() => process.exit(1));
  });
};

startServer();
