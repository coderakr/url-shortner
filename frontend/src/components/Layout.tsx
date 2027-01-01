import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { ArrowUpRight, LayoutDashboard, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/Button";

export function BrandMark() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
      <ArrowUpRight className="h-4.5 w-4.5 stroke-[2.5]" aria-hidden="true" />
    </span>
  );
}

export function Layout() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-border bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-lg text-ink transition-opacity hover:opacity-85"
          >
            <BrandMark />
            <span className="text-[17px] font-semibold tracking-tight">SnapLink</span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1.5 sm:gap-2.5">
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-soft text-brand-strong"
                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                    }`
                  }
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">My links</span>
                </NavLink>

                <span
                  className="mx-1 hidden h-5 w-px bg-border sm:block"
                  aria-hidden="true"
                />

                <div className="hidden items-center gap-2 md:flex">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-subtle text-xs font-semibold text-ink"
                    aria-hidden="true"
                  >
                    {userInitial}
                  </span>
                  <span className="max-w-[140px] truncate text-sm text-ink-muted">
                    {user?.name}
                  </span>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="min-h-9 px-2.5 sm:px-3"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-brand px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
                >
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6">
          <p className="font-medium text-ink">SnapLink</p>
          <p>Clean short links with expiry controls, QR codes, and private click counts.</p>
        </div>
      </footer>
    </div>
  );
}
