import "dotenv/config";

import { z } from "zod";

const csv = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),

  // MongoDB Atlas connection string.
  DB_KEY: z.string().min(1, "DB_KEY (MongoDB Atlas connection string) is required"),

  // Auth
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().min(1).default("2h"),

  // Website origins allowed to call this API (comma separated, no trailing slash).
  ALLOWED_ORIGINS: z
    .string()
    .min(1, "ALLOWED_ORIGINS is required")
    .transform(csv)
    .refine((list) => list.length > 0, "ALLOWED_ORIGINS needs at least one origin"),

  // Number of reverse proxies in front of the app (so rate limiting sees real client IPs).
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),

  // In-memory read cache for public job reads. 0 disables it.
  CACHE_TTL_SECONDS: z.coerce.number().int().min(0).default(60),

  // Used when a posting is created without an explicit application email.
  DEFAULT_APPLICATION_EMAIL: z.email("DEFAULT_APPLICATION_EMAIL must be a valid email"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
  // Names only, never values: env values can be secrets.
  console.error(`Invalid environment configuration:\n${problems.join("\n")}`);
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
export const isProduction = env.NODE_ENV === "production";
