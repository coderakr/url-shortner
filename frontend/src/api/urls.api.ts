import type {
  CreateUrlPayload,
  ListUrlsResponse,
  ShortUrl,
  UpdateUrlPayload,
  UrlAnalytics,
} from "../types/api";
import { apiRequest } from "./client";

export interface ListUrlsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "all" | "active" | "inactive" | "expired";
  sort?: "newest" | "oldest" | "most_clicked";
}

export const urlsApi = {
  create(payload: CreateUrlPayload) {
    return apiRequest<{ data: ShortUrl }>("/api/urls", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  list(params: ListUrlsParams = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.search?.trim()) query.set("search", params.search.trim());
    if (params.status) query.set("status", params.status);
    if (params.sort) query.set("sort", params.sort);

    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<ListUrlsResponse>(`/api/urls${suffix}`);
  },

  update(id: string, payload: UpdateUrlPayload) {
    return apiRequest<{ data: ShortUrl }>(`/api/urls/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<void>(`/api/urls/${id}`, {
      method: "DELETE",
    });
  },

  analytics(id: string, days = 14) {
    return apiRequest<{ data: UrlAnalytics }>(`/api/urls/${id}/analytics?days=${days}`);
  },
};
