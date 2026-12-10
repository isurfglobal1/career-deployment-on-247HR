import { rateLimit } from "express-rate-limit";

import { tooManyRequests } from "../utils/AppError.js";

// In-memory counters (no disk, no Redis). Fine for a single free-tier instance.
const make = ({ windowMs, limit, message, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req, _res, next) => {
      const retryAfter = Math.ceil(Math.max(req.rateLimit?.resetTime - Date.now(), 1000) / 1000);
      next(tooManyRequests(message, retryAfter));
    },
  });

/** Cheap global guard. */
export const globalLimiter = make({
  windowMs: 60_000,
  limit: 240,
  message: "Too many requests. Please slow down and try again shortly.",
});

/** Failed logins only, per IP (per-email would let anyone lock the admin out). */
export const loginLimiter = make({
  windowMs: 15 * 60_000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many failed sign-in attempts. Please wait a few minutes and try again.",
});
