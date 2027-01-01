import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import { urlsApi } from "../api/urls.api";
import type { ShortUrl } from "../types/api";
import { toDatetimeLocalValue } from "../utils/format";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";

interface EditUrlModalProps {
  url: ShortUrl | null;
  onClose: () => void;
  onUpdated: (updated: ShortUrl) => void;
}

export function EditUrlModal({ url, onClose, onUpdated }: EditUrlModalProps) {
  const [originalUrl, setOriginalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    setOriginalUrl(url.originalUrl);
    setTitle(url.title ?? "");
    setExpiresAt(toDatetimeLocalValue(url.expiresAt));
    setIsActive(url.isActive);
    setError(null);
  }, [url]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!url) return;

    setIsSaving(true);
    setError(null);

    try {
      const response = await urlsApi.update(url.id, {
        originalUrl: originalUrl.trim(),
        title: title.trim() || null,
        isActive,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      onUpdated(response.data);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.getFirstFieldError() ?? err.message);
      } else {
        setError("Could not save changes. Please try again.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(url)}
      onClose={onClose}
      title="Edit link"
      subtitle={url?.shortUrl}
      monoSubtitle
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="edit-original-url"
          label="Destination URL"
          type="url"
          required
          value={originalUrl}
          onChange={(e) => {
            setOriginalUrl(e.target.value);
            if (error) setError(null);
          }}
        />

        <Input
          id="edit-title"
          label="Title"
          placeholder="Optional label for your dashboard"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <Input
          id="edit-expires-at"
          label="Expiration date"
          type="datetime-local"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          hint="Leave blank so this link never expires"
        />

        <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg border border-border bg-canvas/50 px-3.5 py-2.5 text-sm text-ink transition-colors hover:border-border-strong">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-border-strong accent-brand"
          />
          <span>Link is active and accepts redirects</span>
        </label>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
