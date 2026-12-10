import { z } from "zod";

import { email } from "./fields.js";

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(200),
});
