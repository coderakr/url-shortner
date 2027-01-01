import { useState, type FormEvent } from "react";
import { ArrowRight, Link2, SlidersHorizontal, X } from "lucide-react";
import { ApiError } from "../api/client";
import { urlsApi } from "../api/urls.api";
import type { ShortUrl } from "../types/api";
import { extractDomain, sanitizeAliasPreview } from "../utils/format";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

interface ShortenFormProps {
  onCreated: (url: ShortUrl) => void;
  showAdvancedByDefault?: boolean;
  submitLabel?: string;
  compact?: boolean;
}

export function ShortenForm({
  onCreated,
  showAdvancedByDefault = false,
  submitLabel = "Shorten link",
  compact = false,
}: ShortenFormProps) {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [title, setTitle] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(showAdvancedByDefault);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewDomain = extractDomain(originalUrl);
  const previewSlug = sanitizeAliasPreview(customAlias);
  const hasPreview = Boolean(previewDomain || previewSlug);
  const activeOptionCount = [customAlias.trim(), title.trim(), expiresAt].filter(Boolean).length;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const trimmedUrl = originalUrl.trim();
    if (!trimmedUrl) {
      setError("Enter a destination URL starting with https:// or http://.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await urlsApi.create({
        originalUrl: trimmedUrl,
        ...(customAlias.trim() ? { customAlias: customAlias.trim().toLowerCase() } : {}),
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
      });

      setOriginalUrl("");
      setCustomAlias("");
      setTitle("");
      setExpiresAt("");
      onCreated(response.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.getFirstFieldError() ?? err.message);
      } else {
        setError("Could not shorten that URL. Check the address and try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div
        className={`flex flex-col gap-2 rounded-xl border bg-surface p-2 transition-[border-color,box-shadow] duration-150 sm:flex-row sm:items-center ${
          error
            ? "border-danger ring-2 ring-danger/15"
            : "border-border-strong focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15"
        }`}
      >
        <div className="relative flex min-w-0 flex-1 items-center">
          <Link2
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            id="shorten-destination"
            type="url"
            inputMode="url"
            autoComplete="url"
            value={originalUrl}
            onChange={(e) => {
              setOriginalUrl(e.target.value);
              if (error) setError(null);
            }}
            placeholder="https://example.com/long-page-url"
            aria-label="Destination URL"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "shorten-error" : undefined}
            className={`w-full min-w-0 rounded-lg bg-transparent pr-9 pl-9 text-ink placeholder:text-ink-subtle focus:outline-none ${
              compact ? "min-h-10 text-sm" : "min-h-11 text-[15px]"
            }`}
          />
          {originalUrl && (
            <button
              type="button"
              onClick={() => {
                setOriginalUrl("");
                setError(null);
              }}
              aria-label="Clear destination URL"
              className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <Button
          type="submit"
          size={compact ? "md" : "lg"}
          isLoading={isSubmitting}
          className="w-full sm:w-auto sm:px-6"
        >
          {submitLabel}
        </Button>
      </div>

      {error && (
        <p
          id="shorten-error"
          role="alert"
          className="text-sm font-medium text-danger"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          aria-expanded={showAdvanced}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showAdvanced ? "Hide link options" : "Alias, title, or expiry"}</span>
          {!showAdvanced && activeOptionCount > 0 && (
            <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand-strong">
              {activeOptionCount}
            </span>
          )}
        </button>

        {hasPreview && (
          <div className="flex min-w-0 max-w-full items-center gap-1.5 text-xs text-ink-muted">
            <span className="truncate font-mono font-medium text-brand-strong">
              /{previewSlug || "auto"}
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-ink-subtle" aria-hidden="true" />
            <span className="truncate font-mono text-ink-muted">
              {previewDomain || "destination"}
            </span>
          </div>
        )}
      </div>

      {showAdvanced && (
        <div className="animate-reveal grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-3">
          <Input
            id="custom-alias"
            label="Custom alias"
            placeholder="spring-launch"
            mono
            value={customAlias}
            onChange={(e) => {
              setCustomAlias(e.target.value);
              if (error) setError(null);
            }}
            hint="3 to 32 letters, numbers, hyphens, or underscores"
          />
          <Input
            id="link-title"
            label="Title"
            placeholder="Launch blog post"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            hint="Shown in your dashboard list"
          />
          <Input
            id="link-expiry"
            label="Expires on"
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            hint="Optional automatic cutoff"
          />
        </div>
      )}
    </form>
  );
}
