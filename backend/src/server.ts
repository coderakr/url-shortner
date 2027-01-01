import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { checkDatabaseHealth, closeDatabase } from "./db/index.js";

const app = createApp();

async function start() {
  const dbStatus = await checkDatabaseHealth();
  if (dbStatus !== "ok") {
    logger.warn(
      "Database is not reachable yet. Server will start, and /api/health/ready will report 503 until PostgreSQL is available."
    );
  }

  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        baseUrl: env.normalizedBaseUrl,
        env: env.NODE_ENV,
        redis: env.isRedisConfigured ? "upstash-enabled" : "disabled",
      },
      `URL shortener API listening on ${env.normalizedBaseUrl}`
    );
  });

  let isShuttingDown = false;

  const shutdown = (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info({ signal }, "Shutting down gracefully...");

    server.close(async (err) => {
      if (err) {
        logger.error({ err }, "Error while closing HTTP server");
        process.exitCode = 1;
      }

      try {
        await closeDatabase();
        logger.info("PostgreSQL pool closed cleanly");
      } catch (dbErr) {
        logger.error({ err: dbErr }, "Error while closing PostgreSQL pool");
        process.exitCode = 1;
      }

      process.exit();
    });

    // Force exit if in-flight requests do not finish within 10 seconds
    setTimeout(() => {
      logger.error("Graceful shutdown timed out; forcing exit");
      process.exit(1);
    }, 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  logger.fatal({ err }, "Failed to start server");
  process.exit(1);
});
