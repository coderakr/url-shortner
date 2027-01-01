import type { Request, Response } from "express";
import {
  clearRefreshTokenCookie,
  REFRESH_COOKIE_NAME,
  setRefreshTokenCookie,
} from "../../utils/cookies.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";
import {
  getUserById,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
} from "./auth.service.js";

function getSessionMeta(req: Request) {
  return {
    userAgent: req.headers["user-agent"],
    ipAddress: req.ip,
  };
}

export async function registerHandler(req: Request, res: Response): Promise<void> {
  const input = req.body as RegisterInput;
  const session = await registerUser(input, getSessionMeta(req));

  setRefreshTokenCookie(res, session.refreshToken);
  res.status(201).json({
    user: session.user,
    accessToken: session.accessToken,
  });
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const input = req.body as LoginInput;
  const session = await loginUser(input, getSessionMeta(req));

  setRefreshTokenCookie(res, session.refreshToken);
  res.status(200).json({
    user: session.user,
    accessToken: session.accessToken,
  });
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  try {
    const session = await refreshSession(rawToken, getSessionMeta(req));
    setRefreshTokenCookie(res, session.refreshToken);
    res.status(200).json({
      user: session.user,
      accessToken: session.accessToken,
    });
  } catch (err) {
    clearRefreshTokenCookie(res);
    throw err;
  }
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await logoutSession(rawToken);
  clearRefreshTokenCookie(res);
  res.status(204).send();
}

export async function meHandler(req: Request, res: Response): Promise<void> {
  const user = await getUserById(req.user!.id);
  res.status(200).json({ user });
}
