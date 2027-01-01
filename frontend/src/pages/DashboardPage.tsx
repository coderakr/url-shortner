import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Link2, Search, X } from "lucide-react";
import { ApiError } from "../api/client";
import { urlsApi, type ListUrlsParams } from "../api/urls.api";
import { AnalyticsModal } from "../components/AnalyticsModal";
import { EditUrlModal } from "../components/EditUrlModal";
import { QrCodeModal } from "../components/QrCodeModal";
import { ShortenForm } from "../components/ShortenForm";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../components/ui/Toast";
import { UrlCard } from "../components/UrlCard";
import type { DashboardSummary, PaginationMeta, ShortUrl } from "../types/api";
import { formatNumber } from "../utils/format";

const DEFAULT_SUMMARY: DashboardSummary = {
  totalLinks: 0,
  activeLinks: 0,
  totalClicks: 0,
  avgClicksPerLink: 0,
};

const STATUS_TABS: Array<{ value: NonNullable<ListUrlsParams["status"]>; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Disabled" },
  { value: "expired", label: "Expired" },
];

export function DashboardPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ShortUrl[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>(DEFAULT_SUMMARY);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<NonNullable<ListUrlsParams["status"]>>("all");
  const [sort, setSort] = useState<NonNullable<ListUrlsParams["sort"]>>("newest");
  const [page, setPage] = useState(1);

  const [qrUrl, setQrUrl] = useState<ShortUrl | null>(null);
  const [analyticsUrl, setAnalyticsUrl] = useState<ShortUrl | null>(null);
  const [editingUrl, setEditingUrl] = useState<ShortUrl | null>(null);
  const [deletingUrl, setDeletingUrl] = useState<ShortUrl | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search input so typing doesn't spam the API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchUrls = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await urlsApi.list({
        page,
        limit: 10,
        search,
        status,
        sort,
      });
      setItems(response.items);
      setSummary(response.summary);
      setPagination(response.pagination);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Could not load your links. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status, sort]);

  useEffect(() => {
    fetchUrls();
  }, [fetchUrls]);

  const handleToggleActive = async (url: ShortUrl) => {
    try {
      const response = await urlsApi.update(url.id, { isActive: !url.isActive });
      setItems((prev) =>
        prev.map((item) => (item.id === url.id ? response.data : item))
      );
      showToast(
        response.data.isActive
          ? `Resumed /${url.shortCode}`
          : `Paused /${url.shortCode}`
      );
      fetchUrls();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not update link status.";
      showToast(message, "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUrl) return;
    setIsDeleting(true);
    const removedCode = deletingUrl.shortCode;
    try {
      await urlsApi.remove(deletingUrl.id);
      setDeletingUrl(null);
      showToast(`Deleted /${removedCode}`);
      fetchUrls();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not delete link.";
      showToast(message, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(searchInput.trim()) || status !== "all";

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
          My links
        </h1>
        <p className="text-sm text-ink-muted">
          Create short links, check click activity, and manage active destinations.
        </p>
      </header>

      <section
        aria-label="Summary metrics"
        className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-4"
      >
        <div className="border-r border-b border-border p-4 sm:px-5 lg:border-b-0">
          <p className="text-xs font-medium text-ink-muted">Total links</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {formatNumber(summary.totalLinks)}
          </p>
        </div>
        <div className="border-b border-border p-4 sm:px-5 lg:border-r lg:border-b-0">
          <p className="text-xs font-medium text-ink-muted">Active</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-success">
            {formatNumber(summary.activeLinks)}
          </p>
        </div>
        <div className="border-r border-border p-4 sm:px-5">
          <p className="text-xs font-medium text-ink-muted">Total clicks</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-brand-strong">
            {formatNumber(summary.totalClicks)}
          </p>
        </div>
        <div className="p-4 sm:px-5">
          <p className="text-xs font-medium text-ink-muted">Average clicks per link</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {summary.avgClicksPerLink}
          </p>
        </div>
      </section>

      <section aria-label="Create a new short link" className="space-y-2.5">
        <h2 className="text-sm font-semibold text-ink">New short link</h2>
        <ShortenForm
          compact
          onCreated={(created) => {
            setPage(1);
            showToast(`Created /${created.shortCode}`);
            fetchUrls();
          }}
        />
      </section>

      <section aria-label="Saved links" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter links by status"
            className="inline-flex w-full overflow-x-auto rounded-lg border border-border bg-surface-subtle p-1 sm:w-auto"
          >
            {STATUS_TABS.map((tab) => {
              const isSelected = status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(1);
                  }}
                  className={`min-h-8 flex-1 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors sm:flex-none ${
                    isSelected
                      ? "bg-surface text-ink shadow-2xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Filter by alias, title, or URL"
                aria-label="Filter links by alias, title, or URL"
                className="min-h-10 w-full rounded-lg border border-border bg-surface py-2 pr-9 pl-9 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-border-strong focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="relative">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as NonNullable<ListUrlsParams["sort"]>);
                  setPage(1);
                }}
                aria-label="Sort links"
                className="min-h-10 w-full appearance-none rounded-lg border border-border bg-surface py-2 pr-9 pl-3 text-sm text-ink transition-colors hover:border-border-strong focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:w-auto"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="most_clicked">Most clicked</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={fetchUrls}>
              Retry
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-xl border border-border bg-surface">
            <Spinner label="Loading your links…" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
              <Link2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-ink">
              {hasActiveFilters ? "No matching links" : "No links yet"}
            </p>
            <p className="mt-1 max-w-xs text-sm text-ink-muted">
              {hasActiveFilters
                ? "Adjust your search query or switch the status filter to see more links."
                : "Paste a destination URL above to create your first short link."}
            </p>
            {hasActiveFilters && (
              <Button variant="secondary" size="sm" onClick={clearFilters} className="mt-4">
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {items.map((url) => (
              <UrlCard
                key={url.id}
                url={url}
                onShowQr={setQrUrl}
                onShowAnalytics={setAnalyticsUrl}
                onEdit={setEditingUrl}
                onToggleActive={handleToggleActive}
                onDelete={setDeletingUrl}
              />
            ))}
          </ul>
        )}

        {pagination && pagination.totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row"
          >
            <p className="text-xs text-ink-muted tabular-nums">
              Page {pagination.page} of {pagination.totalPages} ({formatNumber(pagination.total)} links)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </section>

      <QrCodeModal url={qrUrl} onClose={() => setQrUrl(null)} />
      <AnalyticsModal url={analyticsUrl} onClose={() => setAnalyticsUrl(null)} />
      <EditUrlModal
        url={editingUrl}
        onClose={() => setEditingUrl(null)}
        onUpdated={(updated) => {
          showToast(`Saved /${updated.shortCode}`);
          fetchUrls();
        }}
      />

      <Modal
        isOpen={Boolean(deletingUrl)}
        onClose={() => setDeletingUrl(null)}
        title="Delete short link?"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm leading-relaxed text-ink-muted">
          Deleting{" "}
          <span className="font-mono font-semibold text-ink">
            /{deletingUrl?.shortCode}
          </span>{" "}
          permanently removes the redirect and its click history. This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeletingUrl(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={isDeleting} onClick={handleConfirmDelete}>
            Delete link
          </Button>
        </div>
      </Modal>
    </div>
  );
}
