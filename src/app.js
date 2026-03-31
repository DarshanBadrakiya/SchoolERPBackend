const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const compression = require("compression");

const { errorHandler } = require("./middlewares/errorHandler.middleware");
const { notFound } = require("./middlewares/notFound.middleware");
const { rateLimiter } = require("./middlewares/rateLimiter.middleware");
const { mongoSanitize } = require("./middlewares/sanitize.middleware");
const { requestLogger } = require("./middlewares/logger.middleware");  // ← ADD
const morganMiddleware = require("./utils/morgan.util");               // ← ADD
const v1Routes = require("./api/v1/routes/index");

const app = express();

// ── Logging (must be first) ───────────────────────────────
app.use(morganMiddleware);  // ← FIRST
app.use(requestLogger);     // ← SECOND

// ── Security ──────────────────────────────────────────────
app.use(helmet());
app.use(mongoSanitize);
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://michaela-mesolecithal-nonmanifestly.ngrok-free.dev"
  ],
  credentials: true,
}));

// ── Request Parsing ───────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(compression());

// ── Rate Limiting ─────────────────────────────────────────
app.use("/api", rateLimiter);

// ── Health Check ──────────────────────────────────────────
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK", uptime: process.uptime() });
});

// ── API Routes ────────────────────────────────────────────
app.use("/api/v1", v1Routes);

// ── Error Handling (must be last) ────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;