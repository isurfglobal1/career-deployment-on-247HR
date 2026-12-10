import mongoose from "mongoose";

import { env } from "./env.js";
import { logger } from "../utils/logger.js";

// Strict, injection-resistant defaults for every model.
mongoose.set("sanitizeFilter", true); // wraps user-supplied `$` operators in $eq
mongoose.set("strictQuery", true);
// Fail fast instead of buffering queries for 10s when the DB isn't connected yet.
// The dbReady middleware answers 503 + Retry-After in that window.
mongoose.set("bufferCommands", false);

export const isDbReady = () => mongoose.connection.readyState === 1;

/** Connects in the background and keeps retrying (mongoose doesn't retry the first connect). */
export async function connectWithRetry() {
  let delay = 1000;
  for (;;) {
    try {
      await mongoose.connect(env.DB_KEY, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 5,
        minPoolSize: 0,
      });
      logger.info("mongo.connected");
      return;
    } catch (error) {
      // Log the error name only: connection errors can embed the connection string.
      logger.error("mongo.connect_failed", { error: error.name, retryInMs: delay });
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay = Math.min(delay * 2, 30_000);
    }
  }
}

export const disconnectDb = () => mongoose.disconnect();
