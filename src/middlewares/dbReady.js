import { isDbReady } from "../config/db.js";
import { serviceUnavailable } from "../utils/AppError.js";

/** While Mongo is still connecting (cold start) answer 503 + Retry-After so clients retry. */
export function dbReady(_req, _res, next) {
  if (isDbReady()) return next();
  next(serviceUnavailable("The server is starting up. Please try again in a few seconds."));
}
