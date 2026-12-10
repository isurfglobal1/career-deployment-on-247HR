/** An error that is safe to show to the client: stable `code` + human-readable `message`. */
export class AppError extends Error {
  constructor(status, code, message, { details, headers } = {}) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

export const badRequest = (message, details) =>
  new AppError(400, "VALIDATION_ERROR", message, { details });
export const unauthorized = (message = "Authentication required", code = "UNAUTHORIZED") =>
  new AppError(401, code, message, { headers: { "WWW-Authenticate": "Bearer" } });
export const notFound = (message = "Resource not found", code = "NOT_FOUND") =>
  new AppError(404, code, message);
export const conflict = (message, code = "CONFLICT") => new AppError(409, code, message);
export const gone = (message, code = "GONE") => new AppError(410, code, message);
export const tooManyRequests = (message, retryAfterSeconds) =>
  new AppError(429, "RATE_LIMITED", message, {
    headers: retryAfterSeconds ? { "Retry-After": String(retryAfterSeconds) } : undefined,
  });
export const serviceUnavailable = (message, retryAfterSeconds = 5) =>
  new AppError(503, "SERVICE_UNAVAILABLE", message, {
    headers: { "Retry-After": String(retryAfterSeconds) },
  });
