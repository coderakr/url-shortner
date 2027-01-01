import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { redis } from "../../config/redis.js";

export interface CachedUrlEntry {
  id: string;
  originalUrl: string;
  isActive: boolean;
  expiresAt: string | null;
}

const NOT_FOUND_SENTINEL = "__NOT_FOUND__";

function cacheKey(shortCode: string): string {
  return `url:${shortCode}`;
}

function computeTtlSeconds(expiresAt: Date | null): number {
  if (!expiresAt) return env.CACHE_TTL_SECONDS;
  const remainingSeconds = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
  if (remainingSeconds <= 0) return 0;
  return Math.min(env.CACHE_TTL_SECONDS, remainingSeconds);
}

/**
 * Reads a short code entry from Upstash Redis.
 * - `status: "hit"` -> cached URL found
 * - `status: "not_found"` -> negative-cached miss (protects DB from spam)
 * - `status: "miss"` -> query PostgreSQL
 */
export async function getCachedUrl(
  shortCode: string
): Promise<
  | { status: "hit"; value: CachedUrlEntry }
  | { status: "not_found" }
  | { status: "miss" }
> {
  if (!redis) return { status: "miss" };

  try {
    const raw = await redis.get<CachedUrlEntry | string>(cacheKey(shortCode));
    if (raw === null || raw === undefined) {
      return { status: "miss" };
    }
    if (raw === NOT_FOUND_SENTINEL) {
      return { status: "not_found" };
    }
    // Upstash auto-deserializes JSON, though guard against plain strings just in case
    const value: CachedUrlEntry =
      typeof raw === "string" ? (JSON.parse(raw) as CachedUrlEntry) : raw;
    return { status: "hit", value };
  } catch (err) {
    logger.warn({ err, shortCode }, "Failed to read URL from Upstash cache");
    return { status: "miss" };
  }
}

export async function setCachedUrl(
  shortCode: string,
  entry: CachedUrlEntry
): Promise<void> {
  if (!redis) return;

  const expiresAtDate = entry.expiresAt ? new Date(entry.expiresAt) : null;
  const ttl = computeTtlSeconds(expiresAtDate);
  if (ttl <= 0) return;

  try {
    await redis.set(cacheKey(shortCode), entry, { ex: ttl });
  } catch (err) {
    logger.warn({ err, shortCode }, "Failed to write URL to Upstash cache");
  }
}

export async function setCachedNotFound(shortCode: string): Promise<void> {
  if (!redis) return;

  try {
    await redis.set(cacheKey(shortCode), NOT_FOUND_SENTINEL, {
      ex: env.NEGATIVE_CACHE_TTL_SECONDS,
    });
  } catch (err) {
    logger.warn({ err, shortCode }, "Failed to write negative cache entry to Upstash");
  }
}

export async function invalidateCachedUrl(shortCode: string): Promise<void> {
  if (!redis) return;

  try {
    await redis.del(cacheKey(shortCode));
  } catch (err) {
    logger.warn({ err, shortCode }, "Failed to invalidate URL in Upstash cache");
  }
}
