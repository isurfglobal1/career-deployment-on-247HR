// Creates the admin user (or resets its password and revokes its old sessions).
// Credentials come from the environment, never from source code:
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long passphrase' npm run admin:create
// Remove ADMIN_PASSWORD from your env afterwards.
import "../src/config/env.js"; // loads + validates .env

import mongoose from "mongoose";
import { z } from "zod";

import { env } from "../src/config/env.js";
import * as userRepository from "../src/repositories/userRepository.js";
import { hashPassword } from "../src/utils/password.js";

const input = z
  .object({
    ADMIN_EMAIL: z.email("ADMIN_EMAIL must be a valid email").transform((e) => e.trim().toLowerCase()),
    ADMIN_PASSWORD: z.string().min(12, "ADMIN_PASSWORD must be at least 12 characters").max(200),
  })
  .safeParse(process.env);

if (!input.success) {
  console.error(input.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n"));
  process.exit(1);
}

await mongoose.connect(env.DB_KEY, { serverSelectionTimeoutMS: 10_000 });
const user = await userRepository.upsertWithPassword(
  input.data.ADMIN_EMAIL,
  await hashPassword(input.data.ADMIN_PASSWORD),
);
console.log(`Admin ready: ${user.email} (any previous sessions are now invalid)`);
await mongoose.disconnect();
