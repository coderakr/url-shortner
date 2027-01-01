export interface ParsedUserAgent {
  deviceType: "desktop" | "mobile" | "tablet" | "bot" | "other";
  browser: string;
  os: string;
}

/**
 * Lightweight, zero-dependency user-agent parser for click analytics.
 * Intentionally simple and readable rather than pulling in a heavy UA database.
 */
export function parseUserAgent(rawUa: string | undefined): ParsedUserAgent {
  if (!rawUa) {
    return { deviceType: "other", browser: "Unknown", os: "Unknown" };
  }

  const ua = rawUa.toLowerCase();

  let deviceType: ParsedUserAgent["deviceType"] = "desktop";
  if (/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|slackbot/.test(ua)) {
    deviceType = "bot";
  } else if (/ipad|tablet|playbook|silk/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua))) {
    deviceType = "tablet";
  } else if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/.test(ua)) {
    deviceType = "mobile";
  }

  let browser = "Other";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera";
  else if (ua.includes("chrome/") && !ua.includes("chromium")) browser = "Chrome";
  else if (ua.includes("safari/") && !ua.includes("chrome/")) browser = "Safari";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("curl/")) browser = "curl";

  let os = "Other";
  if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ios")) os = "iOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("mac os x") || ua.includes("macintosh")) os = "macOS";
  else if (ua.includes("linux")) os = "Linux";

  return { deviceType, browser, os };
}
