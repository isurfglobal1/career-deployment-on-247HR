import * as authService from "../services/authService.js";
import { unauthorized } from "../utils/AppError.js";

/** Requires `Authorization: Bearer <jwt>`; sets req.admin. */
export async function authenticate(req, _res, next) {
  const header = req.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw unauthorized("Please sign in to continue", "UNAUTHORIZED");
  }
  req.admin = await authService.authenticate(token);
  next();
}
