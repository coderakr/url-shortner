export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface ShortUrl {
  id: string;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  isExpired: boolean;
  expiresAt: string | null;
  clickCount: number;
  lastClickedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface DashboardSummary {
  totalLinks: number;
  activeLinks: number;
  totalClicks: number;
  avgClicksPerLink: number;
}

export interface ListUrlsResponse {
  items: ShortUrl[];
  pagination: PaginationMeta;
  summary: DashboardSummary;
}

export interface BreakdownItem {
  label: string;
  count: number;
}

export interface UrlAnalytics {
  url: ShortUrl;
  rangeDays: number;
  totalClicksInRange: number;
  uniqueVisitorsInRange: number;
  dailyClicks: Array<{ date: string; count: number }>;
  topReferrers: BreakdownItem[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
}

export interface CreateUrlPayload {
  originalUrl: string;
  customAlias?: string;
  title?: string;
  expiresAt?: string;
}

export interface UpdateUrlPayload {
  originalUrl?: string;
  title?: string | null;
  isActive?: boolean;
  expiresAt?: string | null;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[] | undefined>;
  };
  requestId?: string;
}
