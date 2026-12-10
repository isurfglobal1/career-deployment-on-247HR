import app from "./app.js";
import { connectWithRetry, disconnectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

// Listen immediately so the platform (and the frontend's wake-up probe) get an answer while
// MongoDB connects in the background; API routes return 503 + Retry-After until it's ready.
const server = app.listen(env.PORT, () => logger.info("server.listening", { port: env.PORT }));

// Stay above typical proxy idle timeouts (~60s) to avoid sporadic 502s on reused connections.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

connectWithRetry();

async function shutdown(signal) {
  logger.info("server.shutdown", { signal });
  server.close(async () => {
    await disconnectDb().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) =>
  logger.error("unhandled_rejection", { message: String(reason?.message ?? reason) }),
);
