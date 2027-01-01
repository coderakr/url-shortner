import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  ilike,
  isNotNull,
  isNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { env } from "../../config/env.js";
import { db } from "../../db/index.js";
import { clickEvents, urls, type UrlRecord } from "../../db/schema.js";
import { generateShortCode } from "../../utils/crypto.js";
import { ConflictError, NotFoundError } from "../../utils/errors.js";
import { buildPaginationMeta, type PaginationMeta } from "../../utils/pagination.js";
import { invalidateCachedUrl, setCachedUrl } from "./url.cache.js";
import type {
  AnalyticsQuery,
  CreateUrlInput,
  ListUrlsQuery,
  UpdateUrlInput,
} from "./url.schema.js";

const MAX_CODE_GENERATION_ATTEMPTS = 5;

export interface UrlResponse {
  id: string;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  isExpired: boolean;
  expiresAt: string | null;
  clickCount: number;
  lastClickedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  totalLinks: number;
  activeLinks: number;
  totalClicks: number;
  avgClicksPerLink: number;
}

export interface ListUrlsResult {
  items: UrlResponse[];
  pagination: PaginationMeta;
  summary: DashboardSummary;
}

export interface BreakdownItem {
  label: string;
  count: number;
}

export interface UrlAnalyticsResult {
  url: UrlResponse;
  rangeDays: number;
  totalClicksInRange: number;
  uniqueVisitorsInRange: number;
  dailyClicks: Array<{ date: string; count: number }>;
  topReferrers: BreakdownItem[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
}

function toUrlResponse(record: UrlRecord): UrlResponse {
  const isExpired = record.expiresAt ? record.expiresAt.getTime() <= Date.now() : false;
  return {
    id: record.id,
    shortCode: record.shortCode,
    shortUrl: `${env.normalizedBaseUrl}/${record.shortCode}`,
    originalUrl: record.originalUrl,
    title: record.title,
    isActive: record.isActive,
    isExpired,
    expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
    clickCount: record.clickCount,
    lastClickedAt: record.lastClickedAt ? record.lastClickedAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function isUniqueViolation(err: unknown): boolean {
  const candidates = [
    err,
    typeof err === "object" && err !== null && "cause" in err
      ? (err as { cause?: unknown }).cause
      : null,
  ];
  return candidates.some(
    (candidate) =>
      typeof candidate === "object" &&
      candidate !== null &&
      "code" in candidate &&
      (candidate as { code?: unknown }).code === "23505"
  );
}

export async function createShortUrl(
  input: CreateUrlInput,
  userId: string | null
): Promise<UrlResponse> {
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;

  if (input.customAlias) {
    try {
      const [created] = await db
        .insert(urls)
        .values({
          shortCode: input.customAlias,
          originalUrl: input.originalUrl,
          title: input.title ?? null,
          userId,
          expiresAt,
        })
        .returning();

      if (!created) {
        throw new Error("Failed to insert shortened URL");
      }

      // Warm the Upstash cache immediately for instant first redirect
      await setCachedUrl(created.shortCode, {
        id: created.id,
        originalUrl: created.originalUrl,
        isActive: created.isActive,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
      });

      return toUrlResponse(created);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          `The custom alias "${input.customAlias}" is already taken`,
          "ALIAS_TAKEN"
        );
      }
      throw err;
    }
  }

  // Random Base62 code with bounded collision retries
  for (let attempt = 1; attempt <= MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
    const shortCode = generateShortCode();
    try {
      const [created] = await db
        .insert(urls)
        .values({
          shortCode,
          originalUrl: input.originalUrl,
          title: input.title ?? null,
          userId,
          expiresAt,
        })
        .returning();

      if (!created) {
        throw new Error("Failed to insert shortened URL");
      }

      await setCachedUrl(created.shortCode, {
        id: created.id,
        originalUrl: created.originalUrl,
        isActive: created.isActive,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
      });

      return toUrlResponse(created);
    } catch (err) {
      if (isUniqueViolation(err) && attempt < MAX_CODE_GENERATION_ATTEMPTS) {
        continue;
      }
      throw err;
    }
  }

  throw new ConflictError("Could not generate a unique short code. Please try again.");
}

export async function listUserUrls(
  userId: string,
  query: ListUrlsQuery
): Promise<ListUrlsResult> {
  const now = new Date();
  const conditions = [eq(urls.userId, userId)];

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(
      ilike(urls.shortCode, pattern),
      ilike(urls.originalUrl, pattern),
      ilike(urls.title, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (query.status === "active") {
    conditions.push(eq(urls.isActive, true));
    const notExpired = or(isNull(urls.expiresAt), gt(urls.expiresAt, now));
    if (notExpired) conditions.push(notExpired);
  } else if (query.status === "inactive") {
    conditions.push(eq(urls.isActive, false));
  } else if (query.status === "expired") {
    conditions.push(isNotNull(urls.expiresAt));
    conditions.push(lte(urls.expiresAt, now));
  }

  const whereClause = and(...conditions);
  const offset = (query.page - 1) * query.limit;

  const orderBy =
    query.sort === "oldest"
      ? asc(urls.createdAt)
      : query.sort === "most_clicked"
        ? desc(urls.clickCount)
        : desc(urls.createdAt);

  const [rows, countRows, summaryRows] = await Promise.all([
    db
      .select()
      .from(urls)
      .where(whereClause)
      .orderBy(orderBy, desc(urls.id))
      .limit(query.limit)
      .offset(offset),
    db.select({ total: count() }).from(urls).where(whereClause),
    db
      .select({
        totalLinks: count(),
        totalClicks: sql<number>`coalesce(sum(${urls.clickCount}), 0)::int`,
        activeLinks: sql<number>`count(*) filter (where ${urls.isActive} = true and (${urls.expiresAt} is null or ${urls.expiresAt} > ${now}))::int`,
      })
      .from(urls)
      .where(eq(urls.userId, userId)),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const stats = summaryRows[0];
  const totalLinks = Number(stats?.totalLinks ?? 0);
  const totalClicks = Number(stats?.totalClicks ?? 0);
  const activeLinks = Number(stats?.activeLinks ?? 0);

  return {
    items: rows.map(toUrlResponse),
    pagination: buildPaginationMeta(query.page, query.limit, total),
    summary: {
      totalLinks,
      activeLinks,
      totalClicks,
      avgClicksPerLink: totalLinks > 0 ? Math.round((totalClicks / totalLinks) * 10) / 10 : 0,
    },
  };
}

export async function getUserUrlById(userId: string, urlId: string): Promise<UrlResponse> {
  const [record] = await db
    .select()
    .from(urls)
    .where(and(eq(urls.id, urlId), eq(urls.userId, userId)))
    .limit(1);

  if (!record) {
    throw new NotFoundError("Short URL not found", "URL_NOT_FOUND");
  }

  return toUrlResponse(record);
}

export async function updateUserUrl(
  userId: string,
  urlId: string,
  input: UpdateUrlInput
): Promise<UrlResponse> {
  const updateValues: Partial<typeof urls.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.originalUrl !== undefined) updateValues.originalUrl = input.originalUrl;
  if (input.title !== undefined) updateValues.title = input.title;
  if (input.isActive !== undefined) updateValues.isActive = input.isActive;
  if (input.expiresAt !== undefined) {
    updateValues.expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  }

  const [updated] = await db
    .update(urls)
    .set(updateValues)
    .where(and(eq(urls.id, urlId), eq(urls.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError("Short URL not found", "URL_NOT_FOUND");
  }

  // Keep Upstash cache consistent with Postgres after edits or toggles
  await invalidateCachedUrl(updated.shortCode);
  if (updated.isActive && (!updated.expiresAt || updated.expiresAt.getTime() > Date.now())) {
    await setCachedUrl(updated.shortCode, {
      id: updated.id,
      originalUrl: updated.originalUrl,
      isActive: updated.isActive,
      expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
    });
  }

  return toUrlResponse(updated);
}

export async function deleteUserUrl(userId: string, urlId: string): Promise<void> {
  const [deleted] = await db
    .delete(urls)
    .where(and(eq(urls.id, urlId), eq(urls.userId, userId)))
    .returning({ shortCode: urls.shortCode });

  if (!deleted) {
    throw new NotFoundError("Short URL not found", "URL_NOT_FOUND");
  }

  await invalidateCachedUrl(deleted.shortCode);
}

export async function getUrlAnalytics(
  userId: string,
  urlId: string,
  query: AnalyticsQuery
): Promise<UrlAnalyticsResult> {
  const [record] = await db
    .select()
    .from(urls)
    .where(and(eq(urls.id, urlId), eq(urls.userId, userId)))
    .limit(1);

  if (!record) {
    throw new NotFoundError("Short URL not found", "URL_NOT_FOUND");
  }

  const sinceDate = new Date();
  sinceDate.setUTCHours(0, 0, 0, 0);
  sinceDate.setUTCDate(sinceDate.getUTCDate() - (query.days - 1));

  const rangeFilter = and(
    eq(clickEvents.urlId, record.id),
    gte(clickEvents.clickedAt, sinceDate)
  );

  const dayExpr = sql<string>`to_char(date_trunc('day', ${clickEvents.clickedAt} AT TIME ZONE 'UTC'), 'YYYY-MM-DD')`;

  const [totalsRows, dailyRows, referrerRows, deviceRows, browserRows] = await Promise.all([
    db
      .select({
        totalClicks: count(),
        uniqueVisitors: sql<number>`count(distinct ${clickEvents.ipHash})::int`,
      })
      .from(clickEvents)
      .where(rangeFilter),
    db
      .select({
        date: dayExpr,
        count: count(),
      })
      .from(clickEvents)
      .where(rangeFilter)
      .groupBy(dayExpr)
      .orderBy(dayExpr),
    db
      .select({
        label: sql<string>`coalesce(${clickEvents.referrer}, 'Direct')`,
        count: count(),
      })
      .from(clickEvents)
      .where(rangeFilter)
      .groupBy(sql`coalesce(${clickEvents.referrer}, 'Direct')`)
      .orderBy(desc(count()))
      .limit(8),
    db
      .select({
        label: sql<string>`coalesce(${clickEvents.deviceType}, 'other')`,
        count: count(),
      })
      .from(clickEvents)
      .where(rangeFilter)
      .groupBy(sql`coalesce(${clickEvents.deviceType}, 'other')`)
      .orderBy(desc(count())),
    db
      .select({
        label: sql<string>`coalesce(${clickEvents.browser}, 'Unknown')`,
        count: count(),
      })
      .from(clickEvents)
      .where(rangeFilter)
      .groupBy(sql`coalesce(${clickEvents.browser}, 'Unknown')`)
      .orderBy(desc(count()))
      .limit(6),
  ]);

  // Fill every calendar day in range with 0 so charts have continuous axes
  const countsByDate = new Map<string, number>();
  for (const row of dailyRows) {
    countsByDate.set(row.date, Number(row.count));
  }

  const dailyClicks: Array<{ date: string; count: number }> = [];
  for (let i = 0; i < query.days; i++) {
    const d = new Date(sinceDate);
    d.setUTCDate(sinceDate.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    dailyClicks.push({ date: key, count: countsByDate.get(key) ?? 0 });
  }

  return {
    url: toUrlResponse(record),
    rangeDays: query.days,
    totalClicksInRange: Number(totalsRows[0]?.totalClicks ?? 0),
    uniqueVisitorsInRange: Number(totalsRows[0]?.uniqueVisitors ?? 0),
    dailyClicks,
    topReferrers: referrerRows.map((r) => ({ label: r.label, count: Number(r.count) })),
    devices: deviceRows.map((r) => ({ label: r.label, count: Number(r.count) })),
    browsers: browserRows.map((r) => ({ label: r.label, count: Number(r.count) })),
  };
}
