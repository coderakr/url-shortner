import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { QrCodeModal } from "../components/QrCodeModal";
import { ShortenForm } from "../components/ShortenForm";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import type { ShortUrl } from "../types/api";
import { truncateUrl } from "../utils/format";

const features = [
  {
    icon: Zap,
    title: "Redis-cached redirects",
    description:
      "Upstash Redis serves hot links from cache with automatic invalidation and negative caching for misses.",
  },
  {
    icon: BarChart3,
    title: "Privacy-friendly analytics",
    description:
      "Track daily clicks, referrers, devices, and browsers with salted IP hashing — no raw visitor IPs stored.",
  },
  {
    icon: ShieldCheck,
    title: "Built for production",
    description:
      "JWT + rotating HttpOnly refresh cookies, bcrypt password hashing, rate limiting, and strict URL validation.",
  },
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const [recentUrl, setRecentUrl] = useState<ShortUrl | null>(null);
  const [qrUrl, setQrUrl] = useState<ShortUrl | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!recentUrl) return;
    try {
      await navigator.clipboard.writeText(recentUrl.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 ring-inset">
          Fast, maintainable PERN URL shortener
        </span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Shorten links you can{" "}
          <span className="text-indigo-600">share, manage, and measure</span>
        </h1>
        <p className="mt-4 text-base text-slate-600 sm:text-lg">
          Create clean short links in seconds. Sign in for custom management, expiration
          controls, QR codes, and click analytics.
        </p>
      </section>

      <section className="mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <ShortenForm onCreated={(created) => {
          setRecentUrl(created);
          setCopied(false);
        }} />

        {recentUrl && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                Your link is ready
              </p>
              <a
                href={recentUrl.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-lg font-semibold text-slate-900 hover:text-indigo-700"
              >
                {recentUrl.shortUrl}
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
              <p className="truncate text-xs text-slate-500">
                {truncateUrl(recentUrl.originalUrl, 68)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setQrUrl(recentUrl)}>
                <QrCode className="h-4 w-4" />
                QR
              </Button>
              <Button size="sm" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </div>
        )}

        {!isAuthenticated && (
          <p className="mt-5 text-center text-xs text-slate-500">
            Want to edit, disable, or track clicks on your links?{" "}
            <Link to="/register" className="font-medium text-indigo-600 hover:underline">
              Create a free account
            </Link>
            .
          </p>
        )}
      </section>

      <section className="mt-16 grid gap-6 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
          </div>
        ))}
      </section>

      <QrCodeModal url={qrUrl} onClose={() => setQrUrl(null)} />
    </div>
  );
}
