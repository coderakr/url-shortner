import { useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Pause,
  Pencil,
  Play,
  QrCode,
  Trash2,
} from "lucide-react";
import type { ShortUrl } from "../types/api";
import { extractDomain, formatDate, formatNumber, truncateUrl } from "../utils/format";
import { Badge } from "./ui/Badge";
import { useToast } from "./ui/Toast";

interface UrlCardProps {
  url: ShortUrl;
  onShowQr: (url: ShortUrl) => void;
  onShowAnalytics: (url: ShortUrl) => void;
  onEdit: (url: ShortUrl) => void;
  onToggleActive: (url: ShortUrl) => void;
  onDelete: (url: ShortUrl) => void;
}

export function UrlCard({
  url,
  onShowQr,
  onShowAnalytics,
  onEdit,
  onToggleActive,
  onDelete,
}: UrlCardProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url.shortUrl);
      setCopied(true);
      showToast(`Copied /${url.shortCode}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy failed. Please copy the link manually.", "error");
    }
  };

  const statusBadge = url.isExpired ? (
    <Badge tone="expired" dot>
      Expired
    </Badge>
  ) : url.isActive ? (
    <Badge tone="active" dot>
      Active
    </Badge>
  ) : (
    <Badge tone="disabled" dot>
      Disabled
    </Badge>
  );

  const domain = extractDomain(url.originalUrl);

  return (
    <li className="group flex flex-col gap-4 px-5 py-4 transition-colors duration-150 hover:bg-canvas/55 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <a
            href={url.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1 font-mono text-[15px] font-semibold text-ink transition-colors hover:text-brand-strong"
          >
            <span className="truncate">/{url.shortCode}</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-colors group-hover:text-brand"
              aria-hidden="true"
            />
          </a>
          {statusBadge}
          {url.title && (
            <span className="truncate text-sm font-medium text-ink">{url.title}</span>
          )}
        </div>

        <p
          className="truncate text-sm text-ink-muted"
          title={url.originalUrl}
        >
          {domain ? (
            <>
              <span className="font-medium text-ink/80">{domain}</span>
              <span className="text-ink-subtle">
                {truncateUrl(url.originalUrl.replace(/^https?:\/\/(www\.)?[^/]+/, ""), 64)}
              </span>
            </>
          ) : (
            truncateUrl(url.originalUrl, 72)
          )}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-ink-subtle">
          <span className="font-medium tabular-nums text-ink-muted">
            {formatNumber(url.clickCount)} {url.clickCount === 1 ? "click" : "clicks"}
          </span>
          <span>Created {formatDate(url.createdAt)}</span>
          {url.expiresAt && (
            <span className={url.isExpired ? "font-medium text-warning" : undefined}>
              {url.isExpired ? "Expired" : "Expires"} {formatDate(url.expiresAt)}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-nowrap">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy short link /${url.shortCode}`}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ${
            copied
              ? "border-success-border bg-success-soft text-success"
              : "border-border bg-surface text-ink hover:border-border-strong hover:bg-surface-subtle"
          }`}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>

        <button
          type="button"
          onClick={() => onShowAnalytics(url)}
          title="Analytics"
          aria-label={`View analytics for /${url.shortCode}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-strong"
        >
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onShowQr(url)}
          title="QR code"
          aria-label={`Show QR code for /${url.shortCode}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <QrCode className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onEdit(url)}
          title="Edit link"
          aria-label={`Edit /${url.shortCode}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onToggleActive(url)}
          title={url.isActive ? "Pause link" : "Resume link"}
          aria-label={url.isActive ? `Pause /${url.shortCode}` : `Resume /${url.shortCode}`}
          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
            url.isActive
              ? "text-ink-muted hover:bg-warning-soft hover:text-warning"
              : "text-brand-strong hover:bg-brand-soft"
          }`}
        >
          {url.isActive ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <span className="mx-0.5 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onDelete(url)}
          title="Delete link"
          aria-label={`Delete /${url.shortCode}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
