import { Router } from "express";

import * as controller from "../controllers/adminJobController.js";
import { authenticate } from "../middlewares/authenticate.js";
import { noStore } from "../middlewares/cacheControl.js";
import { validate } from "../middlewares/validate.js";
import {
  createJobSchema,
  idParamSchema,
  listQuerySchema,
  pinSchema,
  statusSchema,
  updateJobSchema,
} from "../validators/jobSchemas.js";

const router = Router();

// Everything below requires a valid admin token and is never cached.
router.use(noStore, authenticate);

router.get("/", validate({ query: listQuerySchema }), controller.list);
router.post("/", validate({ body: createJobSchema }), controller.create);
router.get("/:id", validate({ params: idParamSchema }), controller.get);
router.put("/:id", validate({ params: idParamSchema, body: updateJobSchema }), controller.update);
router.patch(
  "/:id/status",
  validate({ params: idParamSchema, body: statusSchema }),
  controller.setStatus,
);
router.patch(
  "/:id/pin",
  validate({ params: idParamSchema, body: pinSchema }),
  controller.setPinned,
);
router.delete("/:id", validate({ params: idParamSchema }), controller.remove);

export default router;
