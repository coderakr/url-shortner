# SnapLink — Production-Grade URL Shortener (PERN + TypeScript + Upstash)

A clean, readable, production-ready URL shortener with **separate backend and frontend** projects, built on PostgreSQL, Drizzle ORM, Express 5, React 19, TypeScript, and Upstash Redis.

---

## Features

- **Fast redirects with Upstash Redis caching**
  - Cache-aside strategy (`url:<shortCode>`) with TTL automatically capped to link expiration
  - Negative caching for missing short codes (protects PostgreSQL from cache-penetration spam)
  - Immediate cache warming on create and invalidation on update, disable, or delete
  - Graceful fallback to PostgreSQL if Upstash is unconfigured or temporarily unreachable
- **Production-ready authentication & security**
  - `bcrypt` password hashing
  - Short-lived JWT access tokens kept in memory on the client
  - Rotating opaque refresh tokens stored **SHA-256 hashed** in PostgreSQL and delivered via `HttpOnly` cookies
  - Distributed sliding-window rate limiting via `@upstash/ratelimit` (fails open on Redis outages)
  - `helmet` security headers, strict CORS allowlist, Zod input validation, and reserved-slug protection
  - Protocol allowlist (`http:` / `https:` only) and self-redirect loop prevention
- **Click analytics & link management**
  - Non-blocking `click_events` recording after sending the `302` redirect (`Cache-Control: no-store`)
  - Daily click history, privacy-friendly unique visitor count (salted IP hash), top referrers, devices, and browsers
  - Dashboard with search, status filtering, sorting, pagination, edit/disable/delete, and QR code PNG download
- **Operations & developer experience**
  - Drizzle ORM schema + generated SQL migration (`backend/drizzle/`)
  - Structured Pino logs with `x-request-id` correlation headers
  - `/api/health` (liveness) and `/api/health/ready` (database + Redis readiness)
  - Graceful shutdown on `SIGTERM` / `SIGINT`

---

## Project Structure

```text
url-shortner/
├── docker-compose.yml        # Local PostgreSQL 16 container
├── backend/                  # Express 5 + TypeScript + Drizzle + Upstash Redis API
│   ├── drizzle/              # Generated SQL migrations
│   ├── src/
│   │   ├── config/           # env (Zod), logger (Pino), redis (Upstash)
│   │   ├── db/               # Drizzle pool, schema, migration runner
│   │   ├── middleware/       # auth, errorHandler, rateLimiter, requestLogger, validate
│   │   ├── modules/
│   │   │   ├── auth/         # register, login, refresh rotation, logout, me
│   │   │   ├── urls/         # CRUD, analytics, Upstash cache helpers
│   │   │   └── redirect/     # GET /:shortCode cached redirect + async click tracking
│   │   ├── utils/            # crypto, cookies, errors, pagination, urlValidation, userAgent
│   │   ├── app.ts            # Express app factory
│   │   └── server.ts         # Startup & graceful shutdown
│   └── tests/                # Vitest unit & Supertest API tests
└── frontend/                 # React 19 + Vite + TypeScript + Tailwind CSS v4
    └── src/
        ├── api/              # Fetch client with automatic single-retry token refresh
        ├── components/       # UI primitives, ShortenForm, UrlCard, modals
        ├── context/          # AuthContext (silent session restore on load)
        ├── pages/            # Home, Login, Register, Dashboard, NotFound
        ├── types/            # API response & payload types
        └── utils/            # Formatting helpers
```

---

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Configure & run the backend

```bash
cd backend
cp .env.example .env
# Edit .env: set strong JWT_ACCESS_SECRET, IP_HASH_SALT, and optional Upstash Redis credentials

npm run db:migrate   # Applies Drizzle SQL migrations
npm run dev          # Starts API on http://localhost:4000
```

> **Tip:** Generate strong secrets with:
> ```bash
> node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
> ```
>
> **Upstash Redis:** Create a free Redis database at [console.upstash.com](https://console.upstash.com) and paste `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into `backend/.env`. Leaving them blank disables caching and rate limiting so local dev still works seamlessly.

### 3. Configure & run the frontend

```bash
cd frontend
cp .env.example .env
npm run dev          # Starts Vite dev server on http://localhost:5173
```

The Vite dev server automatically proxies `/api/*` requests to `http://localhost:4000`.

---

## API Overview

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Liveness probe |
| `GET` | `/api/health/ready` | Public | Database & Redis readiness probe |
| `POST` | `/api/auth/register` | Public | Create account (sets refresh cookie, returns access token) |
| `POST` | `/api/auth/login` | Public | Sign in (sets refresh cookie, returns access token) |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token & issue new access token |
| `POST` | `/api/auth/logout` | Cookie | Revoke refresh token & clear cookie |
| `GET` | `/api/auth/me` | Bearer JWT | Get current user |
| `POST` | `/api/urls` | Optional JWT | Shorten URL (associates with user if authenticated) |
| `GET` | `/api/urls` | Bearer JWT | Paginated list + summary stats (`page`, `limit`, `search`, `status`, `sort`) |
| `GET` | `/api/urls/:id` | Bearer JWT | Get single owned link |
| `PATCH` | `/api/urls/:id` | Bearer JWT | Update destination, title, active state, or expiration (invalidates cache) |
| `DELETE` | `/api/urls/:id` | Bearer JWT | Delete link & invalidate cache |
| `GET` | `/api/urls/:id/analytics` | Bearer JWT | Daily clicks, unique visitors, referrers, devices, browsers (`days=1..90`) |
| `GET` | `/:shortCode` | Public | Cached `302` redirect + non-blocking click tracking |

---

## Scripts

**Backend (`backend/`):**
- `npm run dev` — Watch mode with `tsx`
- `npm run typecheck` — Strict TypeScript check
- `npm run build` — Compile to `dist/`
- `npm start` — Run compiled production server
- `npm test` — Run Vitest test suite
- `npm run db:generate` — Generate a new Drizzle migration after editing `src/db/schema.ts`
- `npm run db:migrate` — Apply pending SQL migrations

**Frontend (`frontend/`):**
- `npm run dev` — Vite development server
- `npm run typecheck` — Strict TypeScript check
- `npm run build` — Typecheck and build production bundle to `dist/`
- `npm run preview` — Preview production bundle locally

---

## Production Deployment Notes

- Set `NODE_ENV=production`, a strong `JWT_ACCESS_SECRET` (32+ chars), and `IP_HASH_SALT` (16+ chars).
- Set `BASE_URL` to your public backend URL (used to construct returned short URLs and block self-redirect loops).
- Set `CORS_ORIGINS` to your deployed frontend origin(s), comma-separated.
- Set `TRUST_PROXY=1` (or the hop count) when deploying behind a reverse proxy/load balancer so `req.ip` reflects the real client IP for rate limiting and hashed analytics.
- Note on cross-site cookies: in production, refresh cookies use `Secure` and `SameSite=None`, so both frontend and backend should be served over HTTPS.
- Set `VITE_API_BASE_URL` in the frontend build environment to your deployed backend origin (e.g. `https://api.example.com`).
