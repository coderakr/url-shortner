import { useEffect, useState } from "react";
import { urlsApi } from "../api/urls.api";
import type { BreakdownItem, ShortUrl, UrlAnalytics } from "../types/api";
import { formatNumber, formatShortDay } from "../utils/format";
import { Modal } from "./ui/Modal";
import { Spinner } from "./ui/Spinner";

interface AnalyticsModalProps {
  url: ShortUrl | null;
  onClose: () => void;
}

function BreakdownList({ title, items }: { title: string; items: BreakdownItem[] }) {
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">No data yet</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate pr-2 font-medium capitalize text-slate-700">
                  {item.label}
                </span>
                <span className="tabular-nums text-slate-500">
                  {formatNumber(item.count)}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AnalyticsModal({ url, onClose }: AnalyticsModalProps) {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<UrlAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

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

  const maxDaily = Math.max(1, ...(data?.dailyClicks.map((d) => d.count) ?? [0]));

  return (
    <Modal
      isOpen={Boolean(url)}
      onClose={onClose}
      title={url?.title || `/${url?.shortCode ?? ""}`}
      subtitle={url?.shortUrl}
      maxWidthClass="max-w-3xl"
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Timeframe
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {[7, 14, 30].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setDays(option)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                days === option
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {option}d
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading click analytics…" />
      ) : error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">All-time clicks</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                {formatNumber(data.url.clickCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Clicks ({days}d)</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-indigo-600">
                {formatNumber(data.totalClicksInRange)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Unique visitors ({days}d)</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600">
                {formatNumber(data.uniqueVisitorsInRange)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Daily clicks</h3>
            <div className="flex h-36 items-end gap-1.5">
              {data.dailyClicks.map((point) => {
                const heightPercent =
                  point.count > 0 ? Math.max(8, (point.count / maxDaily) * 100) : 2;
                return (
                  <div
                    key={point.date}
                    title={`${formatShortDay(point.date)}: ${point.count} clicks`}
                    className="group flex h-full flex-1 flex-col items-center justify-end"
                  >
                    <div
                      className={`w-full rounded-t-sm transition-colors ${
                        point.count > 0
                          ? "bg-indigo-500 group-hover:bg-indigo-600"
                          : "bg-slate-200"
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-400">
              <span>{data.dailyClicks[0] ? formatShortDay(data.dailyClicks[0].date) : ""}</span>
              <span>
                {data.dailyClicks[data.dailyClicks.length - 1]
                  ? formatShortDay(data.dailyClicks[data.dailyClicks.length - 1]!.date)
                  : ""}
              </span>
            </div>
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
