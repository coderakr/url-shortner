import { env } from "../config/env.js";

const MAX_URL_LENGTH = 2048;

/**
 * Route prefixes and common application slugs that must never be used
 * as custom short codes.
 */
export const RESERVED_SLUGS = new Set([
  "api",
  "auth",
  "health",
  "ready",
  "login",
  "logout",
  "register",
  "signup",
  "signin",
  "dashboard",
  "admin",
  "settings",
  "account",
  "profile",
  "docs",
  "static",
  "assets",
  "public",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export const CUSTOM_ALIAS_REGEX = /^[a-z0-9](?:[a-z0-9_-]{1,30}[a-z0-9])?$/;

export type UrlValidationResult =
  | { ok: true; normalizedUrl: string }
  | { ok: false; reason: string };

/**
 * Validates and normalizes a destination URL.
 * Rejects non-HTTP(S) protocols (e.g. javascript:, data:, file:) and
 * prevents self-referencing redirect loops.
 */
export function validateDestinationUrl(
  rawUrl: string,
  baseHost = env.baseHost
): UrlValidationResult {
  const trimmed = rawUrl.trim();

  if (!trimmed) {
    return { ok: false, reason: "URL is required" };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return { ok: false, reason: `URL must be ${MAX_URL_LENGTH} characters or fewer` };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Please enter a valid absolute URL (including https://)" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "Only http:// and https:// URLs are allowed" };
  }

  if (!parsed.hostname || parsed.hostname.includes(" ")) {
    return { ok: false, reason: "URL hostname is invalid" };
  }

  if (parsed.host.toLowerCase() === baseHost.toLowerCase()) {
    return { ok: false, reason: "You cannot shorten a URL pointing to this service" };
  }

  return { ok: true, normalizedUrl: parsed.toString() };
}

export function isReservedSlug(code: string): boolean {
  return RESERVED_SLUGS.has(code.toLowerCase());
}

/**
 * Extracts only the hostname from a Referer header so analytics stay clean
 * and don't leak query parameters or private paths.
 */
export function extractReferrerHost(referer: string | undefined): string | null {
  if (!referer) return null;
  try {
    const parsed = new URL(referer);
    return parsed.hostname.toLowerCase().slice(0, 255);
  } catch {
    return null;
  }
}
