import crypto from "node:crypto";
import { env } from "../config/env.js";

const BASE62_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * Generates a cryptographically random, URL-safe Base62 short code.
 * Uses rejection sampling so every character has uniform probability (no modulo bias).
 */
export function generateShortCode(length = env.SHORT_CODE_LENGTH): string {
  const alphabetLength = BASE62_ALPHABET.length; // 62
  const maxValidByte = 256 - (256 % alphabetLength); // 248

  let code = "";
  while (code.length < length) {
    const bytes = crypto.randomBytes(length - code.length + 4);
    for (const byte of bytes) {
      if (byte >= maxValidByte) continue;
      code += BASE62_ALPHABET[byte % alphabetLength];
      if (code.length === length) break;
    }
  }
  return code;
}

/** Generates a high-entropy opaque token for refresh cookies. */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString("base64url");
}

/** Computes a deterministic SHA-256 hex digest (used for refresh token storage). */
export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** Hashes an IP address with a server-side salt so raw visitor IPs are not stored. */
export function hashIpAddress(ip: string | undefined): string | null {
  if (!ip) return null;
  return sha256(`${env.IP_HASH_SALT}:${ip}`);
}
