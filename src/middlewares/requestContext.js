import { randomUUID } from "node:crypto";

import { logger } from "../utils/logger.js";

/** Attaches a request id (returned to the client for support) and logs one line per request. */
export function requestContext(req, res, next) {
  req.id = randomUUID();
  res.setHeader("X-Request-Id", req.id);
  const startedAt = process.hrtime.bigint();

  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
    // Path only (no query string, no body, no headers): they may contain secrets.
    logger.info("request", {
      requestId: req.id,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      ms: Math.round(ms),
    });
  });
  next();
}
