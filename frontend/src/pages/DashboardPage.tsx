import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Link2, Search } from "lucide-react";
import { ApiError } from "../api/client";
import { urlsApi, type ListUrlsParams } from "../api/urls.api";
import { AnalyticsModal } from "../components/AnalyticsModal";
import { EditUrlModal } from "../components/EditUrlModal";
import { QrCodeModal } from "../components/QrCodeModal";
import { ShortenForm } from "../components/ShortenForm";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Spinner } from "../components/ui/Spinner";
import { UrlCard } from "../components/UrlCard";
import type { DashboardSummary, PaginationMeta, ShortUrl } from "../types/api";
import { formatNumber } from "../utils/format";

const DEFAULT_SUMMARY: DashboardSummary = {
  totalLinks: 0,
  activeLinks: 0,
  totalClicks: 0,
  avgClicksPerLink: 0,
};

export function DashboardPage() {
  const [items, setItems] = useState<ShortUrl[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>(DEFAULT_SUMMARY);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ListUrlsParams["status"]>("all");
  const [sort, setSort] = useState<ListUrlsParams["sort"]>("newest");
  const [page, setPage] = useState(1);

  const [qrUrl, setQrUrl] = useState<ShortUrl | null>(null);
  const [analyticsUrl, setAnalyticsUrl] = useState<ShortUrl | null>(null);
  const [editingUrl, setEditingUrl] = useState<ShortUrl | null>(null);
  const [deletingUrl, setDeletingUrl] = useState<ShortUrl | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search input so typing doesn't spam the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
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
        setError("Failed to load your links.");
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
      fetchUrls();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update link status.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUrl) return;
    setIsDeleting(true);
    try {
      await urlsApi.remove(deletingUrl.id);
      setDeletingUrl(null);
      fetchUrls();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete link.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your links</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create, edit, filter, and inspect click performance for all your short URLs.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total links</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
            {formatNumber(summary.totalLinks)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Active links</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600">
            {formatNumber(summary.activeLinks)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total clicks</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-indigo-600">
            {formatNumber(summary.totalClicks)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Avg clicks / link</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
            {summary.avgClicksPerLink}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Create a new short link</h2>
        <ShortenForm
          onCreated={() => {
            setPage(1);
            fetchUrls();
          }}
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by alias, title, or URL…"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as ListUrlsParams["status"]);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Disabled</option>
              <option value="expired">Expired</option>
            </select>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as ListUrlsParams["sort"]);
                setPage(1);
              }}
              aria-label="Sort links"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="most_clicked">Most clicked</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {isLoading ? (
          <Spinner label="Loading your links…" />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Link2 className="h-6 w-6" />
            </span>
            <p className="text-sm font-medium text-slate-900">No links found</p>
            <p className="mt-1 text-xs text-slate-500">
              {search || status !== "all"
                ? "Try clearing your search or status filter."
                : "Shorten your first URL above to get started."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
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
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} links)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <QrCodeModal url={qrUrl} onClose={() => setQrUrl(null)} />
      <AnalyticsModal url={analyticsUrl} onClose={() => setAnalyticsUrl(null)} />
      <EditUrlModal
        url={editingUrl}
        onClose={() => setEditingUrl(null)}
        onUpdated={() => fetchUrls()}
      />

      <Modal
        isOpen={Boolean(deletingUrl)}
        onClose={() => setDeletingUrl(null)}
        title="Delete short link?"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-slate-600">
          This will permanently delete{" "}
          <span className="font-semibold text-slate-900">/{deletingUrl?.shortCode}</span>{" "}
          and all associated click analytics. This action cannot be undone.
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
