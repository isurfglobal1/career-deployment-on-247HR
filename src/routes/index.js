import { Router } from "express";

import { dbReady } from "../middlewares/dbReady.js";
import adminJobRoutes from "./adminJobRoutes.js";
import authRoutes from "./authRoutes.js";
import publicJobRoutes from "./publicJobRoutes.js";

const router = Router();

router.use(dbReady);
router.use("/jobs", publicJobRoutes);
router.use("/auth", authRoutes);
router.use("/admin/jobs", adminJobRoutes);

export default router;
