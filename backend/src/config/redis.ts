import { Redis } from "@upstash/redis";
import { env } from "./env.js";
import { logger } from "./logger.js";

/**
 * Shared Upstash Redis client.
 * Returns `null` when Upstash credentials are not configured so local dev
 * and tests can run seamlessly without Redis while falling back to Postgres.
 */
export const redis: Redis | null = env.isRedisConfigured
  ? new Redis({
      url: env.UPSTASH_REDIS_REST_URL!,
      token: env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

if (!redis && !env.isTest) {
  logger.warn(
    "Upstash Redis is not configured (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN missing). " +
      "Caching and distributed rate limiting are disabled."
  );
}

export async function checkRedisHealth(): Promise<"ok" | "disabled" | "error"> {
  if (!redis) return "disabled";
  try {
    const reply = await redis.ping();
    return reply === "PONG" ? "ok" : "error";
  } catch (err) {
    logger.error({ err }, "Upstash Redis health check failed");
    return "error";
  }
}
