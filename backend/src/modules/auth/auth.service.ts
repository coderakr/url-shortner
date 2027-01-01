import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { refreshTokens, users, type User } from "../../db/schema.js";
import { env } from "../../config/env.js";
import { ConflictError, UnauthorizedError } from "../../utils/errors.js";
import { generateOpaqueToken, sha256 } from "../../utils/crypto.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date;
}

export interface AuthSessionResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signAccessToken(user: PublicUser): string {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
    subject: user.id,
  };
  return jwt.sign({ email: user.email, role: user.role }, env.JWT_ACCESS_SECRET, options);
}

async function createRefreshTokenRecord(
  userId: string,
  meta: SessionMetadata
): Promise<string> {
  const rawToken = generateOpaqueToken();
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(refreshTokens).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent: meta.userAgent?.slice(0, 255) ?? null,
    ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
  });

  return rawToken;
}

export async function registerUser(
  input: RegisterInput,
  meta: SessionMetadata
): Promise<AuthSessionResult> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing.length > 0) {
    throw new ConflictError("An account with this email already exists", "EMAIL_TAKEN");
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

  const [created] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to create user record");
  }

  const publicUser = toPublicUser(created);
  const accessToken = signAccessToken(publicUser);
  const refreshToken = await createRefreshTokenRecord(publicUser.id, meta);

  return { user: publicUser, accessToken, refreshToken };
}

export async function loginUser(
  input: LoginInput,
  meta: SessionMetadata
): Promise<AuthSessionResult> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!user) {
    throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
  }

  const publicUser = toPublicUser(user);
  const accessToken = signAccessToken(publicUser);
  const refreshToken = await createRefreshTokenRecord(publicUser.id, meta);

  return { user: publicUser, accessToken, refreshToken };
}

/**
 * Rotates a refresh token: validates the presented token, revokes it,
 * and issues a fresh access + refresh token pair.
 */
export async function refreshSession(
  rawRefreshToken: string | undefined,
  meta: SessionMetadata
): Promise<AuthSessionResult> {
  if (!rawRefreshToken) {
    throw new UnauthorizedError("Missing refresh token", "MISSING_REFRESH_TOKEN");
  }

  const tokenHash = sha256(rawRefreshToken);
  const now = new Date();

  const [stored] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, now)
      )
    )
    .limit(1);

  if (!stored) {
    throw new UnauthorizedError("Refresh token is invalid or expired", "INVALID_REFRESH_TOKEN");
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, stored.userId))
    .limit(1);

  if (!user) {
    throw new UnauthorizedError("Account no longer exists", "INVALID_REFRESH_TOKEN");
  }

  // Revoke the used token to prevent replay (one-time rotation)
  await db
    .update(refreshTokens)
    .set({ revokedAt: now })
    .where(eq(refreshTokens.id, stored.id));

  const publicUser = toPublicUser(user);
  const accessToken = signAccessToken(publicUser);
  const refreshToken = await createRefreshTokenRecord(publicUser.id, meta);

  return { user: publicUser, accessToken, refreshToken };
}

export async function logoutSession(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;

  const tokenHash = sha256(rawRefreshToken);
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)));
}

export async function getUserById(userId: string): Promise<PublicUser> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    throw new UnauthorizedError("Account not found", "USER_NOT_FOUND");
  }
  return toPublicUser(user);
}
