import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { logger } from "../config/logger.js";
import { AppError } from "../utils/errors.js";

function extractPostgresError(err: unknown): { code: string; detail?: string } | null {
  // Check both the error itself and `err.cause` (Drizzle wraps pg errors in DrizzleQueryError.cause)
  const candidates = [
    err,
    typeof err === "object" && err !== null && "cause" in err
      ? (err as { cause?: unknown }).cause
      : null,
  ];

  for (const candidate of candidates) {
    if (
      typeof candidate === "object" &&
      candidate !== null &&
      "code" in candidate &&
      typeof (candidate as { code?: unknown }).code === "string"
    ) {
      return candidate as { code: string; detail?: string };
    }
  }

  return null;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.id;

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, requestId, path: req.path }, err.message);
    }
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
      requestId,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Please check your input fields",
        details: err.flatten().fieldErrors,
      },
      requestId,
    });
    return;
  }

  // Handle malformed JSON bodies from express.json()
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON",
      },
      requestId,
    });
    return;
  }

  // Map common Postgres errors so raw SQL details never leak
  const pgError = extractPostgresError(err);
  if (pgError) {
    if (pgError.code === "23505") {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: "A record with that value already exists",
        },
        requestId,
      });
      return;
    }
    if (pgError.code === "22P02") {
      res.status(400).json({
        error: {
          code: "INVALID_IDENTIFIER",
          message: "The provided identifier format is invalid",
        },
        requestId,
      });
      return;
    }
    if (pgError.code === "42P01") {
      logger.error({ err, requestId, path: req.path }, "Database table missing — run db:migrate");
      res.status(503).json({
        error: {
          code: "DATABASE_NOT_INITIALIZED",
          message: "Database tables are missing. Please run database migrations.",
        },
        requestId,
      });
      return;
    }
  }

  logger.error({ err, requestId, method: req.method, path: req.path }, "Unhandled error");

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
    requestId,
  });
}
