import type { NextFunction, Request, Response } from "express";
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { TooManyRequestsError } from "../utils/errors.js";

function createLimiter(prefix: string, requests: number, window: `${number} ${"s" | "m" | "h" | "d"}`) {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: false,
    prefix: `ratelimit:${prefix}`,
  });
}

function makeRateLimitMiddleware(
  limiter: Ratelimit | null,
  name: string,
  keyFn: (req: Request) => string
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!limiter) {
      next();
      return;
    }

    try {
      const identifier = keyFn(req);
      const { success, limit, remaining, reset } = await limiter.limit(identifier);

      res.setHeader("X-RateLimit-Limit", String(limit));
      res.setHeader("X-RateLimit-Remaining", String(remaining));
      res.setHeader("X-RateLimit-Reset", String(reset));

      if (!success) {
        const retryAfterSeconds = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
        res.setHeader("Retry-After", String(retryAfterSeconds));
        next(new TooManyRequestsError("Rate limit exceeded. Please slow down and try again."));
        return;
      }

      next();
    } catch (err) {
      // Fail open so a temporary Redis outage does not take down the API
      logger.warn({ err, limiter: name }, "Rate limiter check failed; allowing request");
      next();
    }
  };
}

const byIp = (req: Request) => req.ip || req.socket.remoteAddress || "unknown";
const byUserOrIp = (req: Request) => (req.user?.id ? `user:${req.user.id}` : `ip:${byIp(req)}`);

export const authRateLimiter = makeRateLimitMiddleware(
  createLimiter("auth", 15, "1 m"),
  "auth",
  byIp
);

export const shortenRateLimiter = makeRateLimitMiddleware(
  createLimiter("shorten", 30, "1 m"),
  "shorten",
  byUserOrIp
);

export const redirectRateLimiter = makeRateLimitMiddleware(
  createLimiter("redirect", 120, "1 m"),
  "redirect",
  byIp
);

export const apiRateLimiter = makeRateLimitMiddleware(
  createLimiter("api", 100, "1 m"),
  "api",
  byUserOrIp
);
