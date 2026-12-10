import { AppError } from "../utils/AppError.js";
import { logger } from "../utils/logger.js";

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, "ROUTE_NOT_FOUND", `No route for ${req.method} ${req.path}`));
}

/** Maps any thrown error to a clear, safe JSON response. Stack traces never leave the server. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const known = toAppError(err);

  if (!known) {
    logger.error("unhandled_error", { requestId: req.id, name: err?.name, message: err?.message, stack: err?.stack });
  }
  const error = known ?? new AppError(500, "INTERNAL_ERROR", "Something went wrong on our side. Please try again.");

  if (error.headers) res.set(error.headers);
  res.status(error.status).json({
    error: {
      code: error.code,
      message: error.message,
      ...(error.details && { details: error.details }),
      requestId: req.id,
    },
  });
}

function toAppError(err) {
  if (err instanceof AppError) return err;

  // body-parser / http-errors
  if (err?.type === "entity.parse.failed") {
    return new AppError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
  if (err?.type === "entity.too.large") {
    return new AppError(413, "PAYLOAD_TOO_LARGE", "The request is too large.");
  }
  if (err?.type === "charset.unsupported" || err?.type === "encoding.unsupported") {
    return new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Unsupported request encoding.");
  }

  // CORS rejection
  if (err?.message === "Origin not allowed") {
    return new AppError(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed to use the API.");
  }

  // Mongoose / MongoDB
  if (err?.name === "ValidationError" && err.errors) {
    return new AppError(400, "VALIDATION_ERROR", "Some fields are invalid.", {
      details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }
  if (err?.name === "CastError") return new AppError(400, "INVALID_ID", "Invalid identifier.");
  if (err?.code === 11000) return new AppError(409, "DUPLICATE", "That record already exists.");
  if (
    ["MongoServerSelectionError", "MongoNetworkError", "MongoNetworkTimeoutError", "MongooseError"].includes(
      err?.name,
    )
  ) {
    return new AppError(503, "DATABASE_UNAVAILABLE", "The database is temporarily unavailable. Please retry.", {
      headers: { "Retry-After": "5" },
    });
  }
  return null;
}
