import { describe, expect, it } from "vitest";
import { generateOpaqueToken, generateShortCode, sha256 } from "../src/utils/crypto.js";
import { parseUserAgent } from "../src/utils/userAgent.js";

describe("crypto helpers", () => {
  it("generates Base62 short codes of the requested length", () => {
    const code = generateShortCode(8);
    expect(code).toMatch(/^[0-9A-Za-z]{8}$/);
  });

  it("generates distinct codes across consecutive calls", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateShortCode()));
    expect(codes.size).toBe(100);
  });

  it("produces deterministic SHA-256 hex digests", () => {
    expect(sha256("hello")).toBe(sha256("hello"));
    expect(sha256("hello")).toHaveLength(64);
    expect(sha256("hello")).not.toBe(sha256("world"));
  });

  it("generates high-entropy opaque tokens", () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1.length).toBeGreaterThan(40);
    expect(t1).not.toBe(t2);
  });
});

describe("parseUserAgent", () => {
  it("identifies desktop Chrome on Windows", () => {
    const result = parseUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
    );
    expect(result).toEqual({ deviceType: "desktop", browser: "Chrome", os: "Windows" });
  });

  it("identifies mobile Safari on iOS", () => {
    const result = parseUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
    );
    expect(result).toEqual({ deviceType: "mobile", browser: "Safari", os: "iOS" });
  });

  it("identifies link preview bots", () => {
    const result = parseUserAgent("Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)");
    expect(result.deviceType).toBe("bot");
  });
});
