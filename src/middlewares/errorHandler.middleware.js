const ApiError = require("../utils/ApiError");

const errorHandler = (err, req, res, next) => {
  // If it's our custom ApiError, use its values
  // Otherwise treat as unknown 500
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message = err instanceof ApiError ? err.message : "Internal Server Error";
  const errors = err instanceof ApiError ? err.errors : [];

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
    // Only expose stack in development
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;