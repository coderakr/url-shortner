import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 sm:py-28">
      <div className="max-w-lg border-l-2 border-brand pl-6">
        <p className="font-mono text-sm font-medium text-brand-strong">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          This route does not match any SnapLink page or the link may have been moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
          >
            Go to home
          </Link>
          {isAuthenticated && (
            <Link
              to="/dashboard"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
            >
              Open dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
