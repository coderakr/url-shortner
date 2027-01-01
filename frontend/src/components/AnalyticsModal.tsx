import { useCallback, useEffect, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { urlsApi } from "../api/urls.api";
import type { BreakdownItem, ShortUrl, UrlAnalytics } from "../types/api";
import { formatNumber, formatShortDay } from "../utils/format";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";
import { Spinner } from "./ui/Spinner";

interface AnalyticsModalProps {
  url: ShortUrl | null;
  onClose: () => void;
}

function BreakdownList({ title, items }: { title: string; items: BreakdownItem[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="rounded-xl border border-border bg-canvas/40 p-4">
      <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-ink-subtle">No recorded visits yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const share = total > 0 ? Math.round((item.count / total) * 100) : 0;
            return (
              <li key={item.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-medium capitalize text-ink">
                    {item.label}
                  </span>
                  <span className="shrink-0 tabular-nums text-ink-muted">
                    {formatNumber(item.count)} ({share}%)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-border/60">
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-300"
                    style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function AnalyticsModal({ url, onClose }: AnalyticsModalProps) {
  const [days, setDays] = useState(14);
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [data, setData] = useState<UrlAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    if (!url) return;
    setIsLoading(true);
    setError(null);
    setActiveIndex(null);

    try {
      const res = await urlsApi.analytics(url.id, days);
      setData(res.data);
    } catch {
      setError("Could not load analytics for this link.");
    } finally {
      setIsLoading(false);
    }
  }, [url, days]);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setActiveIndex(null);

    urlsApi
      .analytics(url.id, days)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load analytics for this link.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [url, days]);

  const dailyClicks = data?.dailyClicks ?? [];
  const maxDaily = Math.max(1, ...dailyClicks.map((d) => d.count));
  const midDaily = Math.round(maxDaily / 2);
  const highlightedPoint =
    activeIndex !== null ? dailyClicks[activeIndex] ?? null : null;

  return (
    <Modal
      isOpen={Boolean(url)}
      onClose={onClose}
      title={url?.title || `/${url?.shortCode ?? ""}`}
      subtitle={url?.shortUrl}
      monoSubtitle
      maxWidthClass="max-w-3xl"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Timeframe"
          className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
        >
          {[7, 14, 30].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={days === option}
              onClick={() => setDays(option)}
              className={`min-h-8 rounded-md px-3 text-xs font-medium transition-colors ${
                days === option
                  ? "bg-surface text-ink shadow-2xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {option} days
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Daily clicks view"
          className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
        >
          <button
            type="button"
            aria-pressed={viewMode === "chart"}
            onClick={() => setViewMode("chart")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
              viewMode === "chart"
                ? "bg-surface text-ink shadow-2xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Chart
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "table"}
            onClick={() => setViewMode("table")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
              viewMode === "table"
                ? "bg-surface text-ink shadow-2xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading click analytics…" />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadAnalytics}>
            Retry
          </Button>
        </div>
      ) : data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-canvas/50 sm:grid-cols-3">
            <div className="border-b border-border p-4 sm:border-r sm:border-b-0">
              <p className="text-xs font-medium text-ink-muted">All-time clicks</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
                {formatNumber(data.url.clickCount)}
              </p>
            </div>
            <div className="border-b border-border p-4 sm:border-r sm:border-b-0">
              <p className="text-xs font-medium text-ink-muted">Clicks in {days} days</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-brand-strong">
                {formatNumber(data.totalClicksInRange)}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs font-medium text-ink-muted">Unique visitors</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-success">
                {formatNumber(data.uniqueVisitorsInRange)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border p-4 sm:p-5">
            <div className="mb-4 flex min-h-5 flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Daily clicks</h3>
              <p aria-live="polite" className="text-xs tabular-nums text-ink-muted">
                {highlightedPoint
                  ? `${formatShortDay(highlightedPoint.date)}: ${formatNumber(highlightedPoint.count)} ${highlightedPoint.count === 1 ? "click" : "clicks"}`
                  : data.totalClicksInRange === 0
                    ? "No clicks recorded in this range"
                    : "Hover or focus a bar for exact counts"}
              </p>
            </div>

            {viewMode === "chart" ? (
              <div className="flex gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-40 w-8 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-ink-subtle"
                >
                  <span>{formatNumber(maxDaily)}</span>
                  <span>{midDaily > 0 && midDaily < maxDaily ? formatNumber(midDaily) : ""}</span>
                  <span>0</span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="relative h-40 border-b border-border">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border/80"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-border/80"
                    />

                    <div
                      role="list"
                      aria-label={`Daily clicks over the last ${days} days`}
                      className="relative flex h-full items-end gap-1"
                      onMouseLeave={() => setActiveIndex(null)}
                    >
                      {dailyClicks.map((point, index) => {
                        const isActive = activeIndex === index;
                        const heightPercent =
                          point.count > 0 ? Math.max(6, (point.count / maxDaily) * 100) : 2;
                        const label = `${formatShortDay(point.date)}: ${formatNumber(point.count)} ${point.count === 1 ? "click" : "clicks"}`;

                        return (
                          <button
                            key={point.date}
                            type="button"
                            role="listitem"
                            aria-label={label}
                            onMouseEnter={() => setActiveIndex(index)}
                            onFocus={() => setActiveIndex(index)}
                            onBlur={() => setActiveIndex(null)}
                            className="group flex h-full flex-1 flex-col items-center justify-end rounded-t-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            <span
                              className={`w-full rounded-t-sm transition-colors duration-150 ${
                                point.count > 0
                                  ? isActive
                                    ? "bg-brand-hover"
                                    : "bg-brand group-hover:bg-brand-hover"
                                  : isActive
                                    ? "bg-border-strong"
                                    : "bg-border"
                              }`}
                              style={{ height: `${heightPercent}%` }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-2 flex justify-between text-[11px] tabular-nums text-ink-subtle">
                    <span>{dailyClicks[0] ? formatShortDay(dailyClicks[0].date) : ""}</span>
                    <span>
                      {dailyClicks[dailyClicks.length - 1]
                        ? formatShortDay(dailyClicks[dailyClicks.length - 1]!.date)
                        : ""}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 border-b border-border bg-surface-subtle text-xs font-medium text-ink-muted">
                    <tr>
                      <th className="px-3.5 py-2">Date</th>
                      <th className="px-3.5 py-2 text-right">Clicks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border tabular-nums">
                    {dailyClicks
                      .slice()
                      .reverse()
                      .map((point) => (
                        <tr key={point.date} className="hover:bg-canvas/60">
                          <td className="px-3.5 py-2 text-ink">
                            {formatShortDay(point.date)}
                          </td>
                          <td className="px-3.5 py-2 text-right font-medium text-ink">
                            {formatNumber(point.count)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <BreakdownList title="Top referrers" items={data.topReferrers} />
            <BreakdownList title="Devices" items={data.devices} />
            <BreakdownList title="Browsers" items={data.browsers} />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
