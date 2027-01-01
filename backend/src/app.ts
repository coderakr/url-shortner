import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { checkRedisHealth } from "./config/redis.js";
import { checkDatabaseHealth } from "./db/index.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { urlsRouter } from "./modules/urls/url.routes.js";
import { redirectRouter } from "./modules/redirect/redirect.routes.js";
import { ForbiddenError, NotFoundError } from "./utils/errors.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  if (env.TRUST_PROXY > 0) {
    app.set("trust proxy", env.TRUST_PROXY);
  }

  // Security headers
  app.use(helmet());

  // Strict CORS allowlist with credentials for HttpOnly refresh cookie
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server requests / curl with no Origin header
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new ForbiddenError(`Origin ${origin} is not allowed by CORS`, "CORS_ORIGIN_DENIED"));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
    })
  );

  // Body & cookie parsing with tight size limit
  app.use(express.json({ limit: "16kb" }));
  app.use(cookieParser());
  app.use(requestLogger);

  // Health & readiness probes
  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/health/ready", async (_req, res) => {
    const [dbStatus, redisStatus] = await Promise.all([
      checkDatabaseHealth(),
      checkRedisHealth(),
    ]);

    const isReady = dbStatus === "ok";
    res.status(isReady ? 200 : 503).json({
      status: isReady ? (redisStatus === "error" ? "degraded" : "ok") : "unavailable",
      services: {
        database: dbStatus,
        redis: redisStatus,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Feature API routes
  app.use("/api/auth", authRouter);
  app.use("/api/urls", urlsRouter);

  // Catch unknown /api/* paths before the /:shortCode redirect route
  app.use("/api", (_req, _res, next) => {
    next(new NotFoundError("API endpoint not found", "ENDPOINT_NOT_FOUND"));
  });

  // Public short URL redirect route (mounted last)
  app.use("/", redirectRouter);

  // Fallback 404 handler
  app.use((_req, _res, next) => {
    next(new NotFoundError("Route not found", "NOT_FOUND"));
  });

  // Centralized error handler (must be registered last)
  app.use(errorHandler);

  return app;
}
