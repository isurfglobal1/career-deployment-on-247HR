import { Router } from "express";

import * as controller from "../controllers/publicJobController.js";
import { publicCache } from "../middlewares/cacheControl.js";
import { validate } from "../middlewares/validate.js";
import { slugParamSchema } from "../validators/jobSchemas.js";

const router = Router();

router.get("/", publicCache, controller.list);
router.get("/:slug", validate({ params: slugParamSchema }), publicCache, controller.getBySlug);

export default router;
