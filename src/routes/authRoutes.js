import { Router } from "express";

import * as controller from "../controllers/authController.js";
import { noStore } from "../middlewares/cacheControl.js";
import { loginLimiter } from "../middlewares/rateLimiters.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema } from "../validators/authSchemas.js";

const router = Router();

router.post(
  "/login",
  noStore,
  loginLimiter,
  validate({ body: loginSchema }, { hideDetails: true }),
  controller.login,
);

export default router;
