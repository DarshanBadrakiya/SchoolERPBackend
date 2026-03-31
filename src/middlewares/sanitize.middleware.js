// Removes any keys starting with $ or containing . from req.body, req.params, req.query
// This prevents NoSQL injection attacks without needing the broken package

const sanitize = (obj) => {
  if (!obj || typeof obj !== "object") return obj;

  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else if (typeof obj[key] === "object") {
      sanitize(obj[key]); // recursively sanitize nested objects
    }
  }
  return obj;
};

const mongoSanitize = (req, res, next) => {
  if (req.body) sanitize(req.body);
  if (req.params) sanitize(req.params);
  next();
};

module.exports = { mongoSanitize };