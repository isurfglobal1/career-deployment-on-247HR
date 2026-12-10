import { PUBLIC_CACHE_SECONDS } from "../config/constants.js";

export const noStore = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
};

/** Short browser cache for public reads (no stale-while-revalidate, so edits show up fast). */
export const publicCache = (_req, res, next) => {
  res.setHeader("Cache-Control", `public, max-age=${PUBLIC_CACHE_SECONDS}`);
  next();
};
