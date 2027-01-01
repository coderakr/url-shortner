import type { ApiErrorPayload, AuthResponse } from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ?? "";

/**
 * In-memory access token storage.
 * Keeping the short-lived JWT in memory (not localStorage) protects it from
 * persistent XSS theft, while the HttpOnly refresh cookie keeps sessions alive.
 */
let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[] | undefined>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[] | undefined>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  getFirstFieldError(): string | null {
    if (!this.details) return null;
    for (const messages of Object.values(this.details)) {
      if (messages && messages.length > 0 && messages[0]) {
        return messages[0];
      }
    }
    return null;
  }
}

async function performRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as AuthResponse;
        accessToken = data.accessToken;
        return data.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { skipAuthRefresh = false, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (rest.body && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (accessToken && !requestHeaders.has("Authorization")) {
    requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: requestHeaders,
    credentials: "include",
  });

  // Automatically attempt a single silent token refresh on 401
  if (response.status === 401 && !skipAuthRefresh && accessToken !== null) {
    const newToken = await performRefresh();
    if (newToken) {
      requestHeaders.set("Authorization", `Bearer ${newToken}`);
      const retryResponse = await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers: requestHeaders,
        credentials: "include",
      });
      return parseResponse<T>(retryResponse);
    }
    accessToken = null;
    onSessionExpired?.();
  }

  return parseResponse<T>(response);
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");

  if (!response.ok) {
    if (isJson) {
      const payload = (await response.json()) as ApiErrorPayload;
      throw new ApiError(
        response.status,
        payload.error?.code ?? "REQUEST_FAILED",
        payload.error?.message ?? "Request failed",
        payload.error?.details
      );
    }
    throw new ApiError(response.status, "REQUEST_FAILED", response.statusText || "Request failed");
  }

  return (await response.json()) as T;
}
