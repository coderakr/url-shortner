import { describe, expect, it } from "vitest";
import {
  CUSTOM_ALIAS_REGEX,
  extractReferrerHost,
  isReservedSlug,
  validateDestinationUrl,
} from "../src/utils/urlValidation.js";

describe("validateDestinationUrl", () => {
  it("accepts valid http and https URLs", () => {
    expect(validateDestinationUrl("https://example.com/docs?page=2")).toEqual({
      ok: true,
      normalizedUrl: "https://example.com/docs?page=2",
    });
    expect(validateDestinationUrl("http://sub.domain.org/path")).toEqual({
      ok: true,
      normalizedUrl: "http://sub.domain.org/path",
    });
  });

  it("rejects dangerous or unsupported protocols", () => {
    expect(validateDestinationUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateDestinationUrl("data:text/html,<h1>Hi</h1>").ok).toBe(false);
    expect(validateDestinationUrl("file:///etc/passwd").ok).toBe(false);
  });

  it("rejects self-referencing redirect loops", () => {
    const result = validateDestinationUrl("http://localhost:4000/abc123", "localhost:4000");
    expect(result.ok).toBe(false);
  });

  it("rejects malformed or empty URLs", () => {
    expect(validateDestinationUrl("").ok).toBe(false);
    expect(validateDestinationUrl("not-a-url").ok).toBe(false);
  });

  it("rejects URLs exceeding the max length", () => {
    const tooLong = `https://example.com/${"a".repeat(2100)}`;
    expect(validateDestinationUrl(tooLong).ok).toBe(false);
  });
});

describe("custom aliases and reserved slugs", () => {
  it("matches valid slugs and rejects invalid ones", () => {
    expect(CUSTOM_ALIAS_REGEX.test("my-link_1")).toBe(true);
    expect(CUSTOM_ALIAS_REGEX.test("ab")).toBe(false);
    expect(CUSTOM_ALIAS_REGEX.test("-leading-dash")).toBe(false);
    expect(CUSTOM_ALIAS_REGEX.test("HasSpaces here")).toBe(false);
  });

  it("blocks reserved application routes", () => {
    expect(isReservedSlug("api")).toBe(true);
    expect(isReservedSlug("DASHBOARD")).toBe(true);
    expect(isReservedSlug("my-campaign")).toBe(false);
  });
});

describe("extractReferrerHost", () => {
  it("extracts only the hostname without query parameters", () => {
    expect(extractReferrerHost("https://News.YCombinator.com/item?id=123")).toBe(
      "news.ycombinator.com"
    );
    expect(extractReferrerHost("invalid-referrer")).toBeNull();
    expect(extractReferrerHost(undefined)).toBeNull();
  });
});
