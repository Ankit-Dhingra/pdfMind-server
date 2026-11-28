const ApiError = require("../utils/ApiError");

const errorHandler = (err, req, res, next) => {
  if (!(err instanceof ApiError)) {
    console.error("Unhandled server error:", err);
  }
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message = err instanceof ApiError ? err.message : "Internal Server Error";
  const errors = err instanceof ApiError ? err.errors : [];

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
    stack: err.stack,
  });
};

module.exports = errorHandler;
