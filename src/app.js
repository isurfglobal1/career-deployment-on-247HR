import cors from "cors";
import express from "express";
import helmet from "helmet";

import { isDbReady } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { globalLimiter } from "./middlewares/rateLimiters.js";
import { requestContext } from "./middlewares/requestContext.js";
import routes from "./routes/index.js";

const app = express();

app.disable("x-powered-by");
// Exact number of proxies in front of us, so req.ip (rate limiting) is the real client IP.
app.set("trust proxy", env.TRUST_PROXY_HOPS);

app.use(helmet());
app.use(
  cors({
    origin: env.ALLOWED_ORIGINS, // exact allowlist; anything else gets no CORS headers
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Authorization", "Content-Type"],
    exposedHeaders: ["X-Request-Id", "Retry-After"],
    maxAge: 600, // cache preflights for 10 minutes
  }),
);
app.use(requestContext);

// Wake-up probe for the frontend. Always 200 once the process is up; `ready` says whether
// the database is connected yet. Deliberately before rate limiting and body parsing.
app.get("/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ status: "ok", ready: isDbReady() });
});

app.use(globalLimiter);
app.use(express.json({ limit: "50kb" }));
app.use("/api/v1", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
