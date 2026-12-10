import { badRequest } from "../utils/AppError.js";

/**
 * Validates and sanitizes req.body / req.params / req.query with zod schemas.
 * Handlers must read the cleaned values from `req.valid`, never from the raw request.
 * `hideDetails` is for auth routes, which must not reveal why input was rejected.
 */
export const validate =
  (schemas, { hideDetails = false } = {}) =>
  (req, _res, next) => {
    req.valid = {};
    const problems = [];

    for (const part of ["params", "query", "body"]) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (result.success) {
        req.valid[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          problems.push({ field: [part === "body" ? "" : part, ...issue.path].filter(Boolean).join("."), message: issue.message });
        }
      }
    }

    if (problems.length === 0) return next();
    next(
      hideDetails
        ? badRequest("Invalid request")
        : badRequest("Some fields are invalid. Please check them and try again.", problems),
    );
  };
