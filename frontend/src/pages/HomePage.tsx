import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Copy, QrCode } from "lucide-react";
import { QrCodeModal } from "../components/QrCodeModal";
import { ShortenForm } from "../components/ShortenForm";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import type { ShortUrl } from "../types/api";
import { truncateUrl } from "../utils/format";

const capabilities = [
  {
    name: "Fast redirects",
    detail:
      "Active links resolve directly from edge cache and expire automatically on the schedule you set.",
  },
  {
    name: "Private click stats",
    detail:
      "Inspect daily traffic, top referrers, devices, and browsers without storing raw visitor IP addresses.",
  },
  {
    name: "Full link control",
    detail:
      "Update destinations, pause links instantly, label entries, and download print-ready QR codes anytime.",
  },
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [recentUrl, setRecentUrl] = useState<ShortUrl | null>(null);
  const [qrUrl, setQrUrl] = useState<ShortUrl | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!recentUrl) return;
    try {
      await navigator.clipboard.writeText(recentUrl.shortUrl);
      setCopied(true);
      showToast("Short link copied to clipboard.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy failed. Select the link and copy it manually.", "error");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-12 pb-20 sm:px-6 sm:pt-20 sm:pb-24">
      <section className="max-w-2xl">
        <h1 className="text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-[3.125rem]">
          Short links built to share and inspect.
        </h1>
        <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-ink-muted sm:text-lg">
          Turn long URLs into clean, readable addresses with custom aliases, expiry
          dates, QR codes, and straightforward click stats.
        </p>
      </section>

      <section aria-label="Shorten a URL" className="mt-9">
        <ShortenForm
          onCreated={(created) => {
            setRecentUrl(created);
            setCopied(false);
            showToast(`Created /${created.shortCode}`);
          }}
        />

        {recentUrl && (
          <div
            role="status"
            aria-live="polite"
            className="animate-reveal mt-5 flex flex-col justify-between gap-4 rounded-xl border border-border border-l-4 border-l-brand bg-surface px-5 py-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                <span className="text-xs font-medium text-ink-muted">Ready to share</span>
              </div>
              <a
                href={recentUrl.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 font-mono text-base font-semibold text-ink transition-colors hover:text-brand-strong sm:text-lg"
              >
                <span className="truncate">{recentUrl.shortUrl}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
              </a>
              <p
                className="truncate text-xs text-ink-muted"
                title={recentUrl.originalUrl}
              >
                {truncateUrl(recentUrl.originalUrl, 74)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setQrUrl(recentUrl)} className="min-h-9">
                <QrCode className="h-4 w-4" aria-hidden="true" />
                QR code
              </Button>
              <Button size="sm" onClick={handleCopy} className="min-h-9">
                {copied ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
          </div>
        )}

        {!isAuthenticated && (
          <p className="mt-4 text-sm text-ink-muted">
            Need to edit destinations, pause links, or view click history?{" "}
            <Link
              to="/register"
              className="font-medium text-brand-strong underline decoration-brand/35 underline-offset-4 transition-colors hover:decoration-brand"
            >
              Create a free account
            </Link>
            .
          </p>
        )}
      </section>

      <section
        aria-label="What SnapLink includes"
        className="mt-20 border-t border-border"
      >
        {capabilities.map((item) => (
          <div
            key={item.name}
            className="grid gap-1.5 border-b border-border py-6 sm:grid-cols-[200px_1fr] sm:items-baseline sm:gap-8"
          >
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              {item.name}
            </h2>
            <p className="max-w-[60ch] text-sm leading-relaxed text-ink-muted">
              {item.detail}
            </p>
          </div>
        ))}
      </section>

      {!isAuthenticated && (
        <section className="mt-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-ink-muted">
            Already have links saved? Sign in to open your dashboard.
          </p>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 text-sm font-medium text-white transition-colors hover:bg-ink/90"
            >
              Create account
            </Link>
          </div>
        </section>
      )}

      <QrCodeModal url={qrUrl} onClose={() => setQrUrl(null)} />
    </div>
  );
}
