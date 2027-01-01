import type { AuthResponse, User } from "../types/api";
import { apiRequest } from "./client";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export const authApi = {
  register(payload: RegisterPayload) {
    return apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
  },

  login(payload: LoginPayload) {
    return apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
  },

  refresh() {
    return apiRequest<AuthResponse>("/api/auth/refresh", {
      method: "POST",
      skipAuthRefresh: true,
    });
  },

  logout() {
    return apiRequest<void>("/api/auth/logout", {
      method: "POST",
      skipAuthRefresh: true,
    });
  },

  me() {
    return apiRequest<{ user: User }>("/api/auth/me");
  },
};
