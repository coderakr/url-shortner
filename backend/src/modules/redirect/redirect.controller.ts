import type { Request, Response } from "express";
import { eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { clickEvents, urls } from "../../db/schema.js";
import { logger } from "../../config/logger.js";
import { hashIpAddress } from "../../utils/crypto.js";
import { GoneError, NotFoundError } from "../../utils/errors.js";
import { extractReferrerHost } from "../../utils/urlValidation.js";
import { parseUserAgent } from "../../utils/userAgent.js";
import {
  getCachedUrl,
  invalidateCachedUrl,
  setCachedNotFound,
  setCachedUrl,
  type CachedUrlEntry,
} from "../urls/url.cache.js";

function isExpired(expiresAt: string | null): boolean {
  return expiresAt !== null && new Date(expiresAt).getTime() <= Date.now();
}

/**
 * Records a click event and increments the link's total counter without
 * blocking the user's redirect response.
 */
async function recordClick(urlId: string, req: Request): Promise<void> {
  const { deviceType, browser, os } = parseUserAgent(req.headers["user-agent"]);
  const referrer = extractReferrerHost(req.headers.referer);
  const ipHash = hashIpAddress(req.ip);
  const now = new Date();

  await Promise.all([
    db.insert(clickEvents).values({
      urlId,
      clickedAt: now,
      referrer,
      deviceType,
      browser,
      os,
      ipHash,
    }),
    db
      .update(urls)
      .set({
        clickCount: sql`${urls.clickCount} + 1`,
        lastClickedAt: now,
      })
      .where(eq(urls.id, urlId)),
  ]);
}

async function resolveShortCode(shortCode: string): Promise<CachedUrlEntry> {
  const cached = await getCachedUrl(shortCode);

  if (cached.status === "not_found") {
    throw new NotFoundError("This short link does not exist", "LINK_NOT_FOUND");
  }

  if (cached.status === "hit") {
    return cached.value;
  }

  // Cache miss: fetch from PostgreSQL
  const [record] = await db
    .select({
      id: urls.id,
      originalUrl: urls.originalUrl,
      isActive: urls.isActive,
      expiresAt: urls.expiresAt,
    })
    .from(urls)
    .where(eq(urls.shortCode, shortCode))
    .limit(1);

  if (!record) {
    await setCachedNotFound(shortCode);
    throw new NotFoundError("This short link does not exist", "LINK_NOT_FOUND");
  }

  const entry: CachedUrlEntry = {
    id: record.id,
    originalUrl: record.originalUrl,
    isActive: record.isActive,
    expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
  };

  if (entry.isActive && !isExpired(entry.expiresAt)) {
    await setCachedUrl(shortCode, entry);
  }

  return entry;
}

export async function redirectHandler(req: Request, res: Response): Promise<void> {
  const shortCode = req.params.shortCode as string;

  // Quickly ignore browser boilerplate requests
  if (shortCode === "favicon.ico" || shortCode === "robots.txt") {
    res.status(204).end();
    return;
  }

  const entry = await resolveShortCode(shortCode);

  if (!entry.isActive) {
    throw new GoneError("This short link has been disabled by its owner", "LINK_DISABLED");
  }

  if (isExpired(entry.expiresAt)) {
    // Evict stale cache entry proactively
    invalidateCachedUrl(shortCode).catch(() => {});
    throw new GoneError("This short link has expired", "LINK_EXPIRED");
  }

  // Use 302 (temporary) with no-store so browsers always hit the server,
  // preserving click analytics and instant disable/expiration behavior.
  res.setHeader("Cache-Control", "no-store");
  res.redirect(302, entry.originalUrl);

  // Fire-and-forget click tracking after the response is sent
  recordClick(entry.id, req).catch((err) => {
    logger.error({ err, urlId: entry.id, shortCode }, "Failed to record click event");
  });
}
