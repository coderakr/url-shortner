import { useState } from "react";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Power,
  QrCode,
  Trash2,
} from "lucide-react";
import type { ShortUrl } from "../types/api";
import { formatDate, formatNumber, truncateUrl } from "../utils/format";
import { Badge } from "./ui/Badge";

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
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API can fail on non-HTTPS origins; silently ignore
    }
  };

  const statusBadge = url.isExpired ? (
    <Badge tone="amber">Expired</Badge>
  ) : url.isActive ? (
    <Badge tone="green">Active</Badge>
  ) : (
    <Badge tone="slate">Disabled</Badge>
  );

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={url.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-base font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            /{url.shortCode}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {statusBadge}
          {url.title && (
            <span className="truncate text-sm font-medium text-slate-700">· {url.title}</span>
          )}
        </div>

        <p className="truncate text-sm text-slate-500" title={url.originalUrl}>
          {truncateUrl(url.originalUrl, 72)}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-400">
          <span className="font-medium text-slate-600">
            {formatNumber(url.clickCount)} {url.clickCount === 1 ? "click" : "clicks"}
          </span>
          <span>Created {formatDate(url.createdAt)}</span>
          {url.expiresAt && <span>Expires {formatDate(url.expiresAt)}</span>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          title="Copy short link"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            copied
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>

        <button
          type="button"
          onClick={() => onShowAnalytics(url)}
          title="View analytics"
          aria-label="View analytics"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
        >
          <BarChart3 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onShowQr(url)}
          title="Show QR code"
          aria-label="Show QR code"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        >
          <QrCode className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onEdit(url)}
          title="Edit link"
          aria-label="Edit link"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        >
          <Pencil className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onToggleActive(url)}
          title={url.isActive ? "Disable link" : "Enable link"}
          aria-label={url.isActive ? "Disable link" : "Enable link"}
          className={`rounded-lg p-2 transition-colors ${
            url.isActive
              ? "text-emerald-600 hover:bg-emerald-50"
              : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          }`}
        >
          <Power className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(url)}
          title="Delete link"
          aria-label="Delete link"
          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
