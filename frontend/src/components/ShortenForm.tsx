import { useState, type FormEvent } from "react";
import { ChevronDown, ChevronUp, Link2, Sparkles } from "lucide-react";
import { ApiError } from "../api/client";
import { urlsApi } from "../api/urls.api";
import type { ShortUrl } from "../types/api";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

interface ShortenFormProps {
  onCreated: (url: ShortUrl) => void;
  showAdvancedByDefault?: boolean;
  submitLabel?: string;
}

export function ShortenForm({
  onCreated,
  showAdvancedByDefault = false,
  submitLabel = "Shorten URL",
}: ShortenFormProps) {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [title, setTitle] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(showAdvancedByDefault);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const trimmedUrl = originalUrl.trim();
    if (!trimmedUrl) {
      setError("Please enter a destination URL.");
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
        setError("Could not shorten that URL. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="url"
            value={originalUrl}
            onChange={(e) => setOriginalUrl(e.target.value)}
            placeholder="https://example.com/a-very-long-link-you-want-to-share"
            required
            aria-label="Destination URL"
            className="block w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
          />
        </div>
        <Button type="submit" size="lg" isLoading={isSubmitting} className="rounded-xl px-6">
          <Sparkles className="h-4 w-4" />
          {submitLabel}
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-indigo-600"
        >
          {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showAdvanced ? "Hide options" : "Custom alias, title & expiration"}
        </button>

        {showAdvanced && (
          <div className="mt-3 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <Input
              id="custom-alias"
              label="Custom alias"
              placeholder="spring-launch"
              value={customAlias}
              onChange={(e) => setCustomAlias(e.target.value)}
              hint="3–32 chars (a-z, 0-9, -, _)"
            />
            <Input
              id="link-title"
              label="Title (optional)"
              placeholder="Product launch blog"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              id="link-expiry"
              label="Expires at (optional)"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
        )}
      </div>
    </form>
  );
}
