import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { ApiError } from "../api/client";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";

const accountBenefits = [
  "Edit destinations or pause any link without changing its address",
  "Set automatic expiration dates for campaigns and temporary shares",
  "See daily clicks, referrers, devices, and browsers in one place",
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.getFirstFieldError() ?? err.message);
      } else {
        setError("Unable to sign in. Check your connection and try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-[1fr_1.05fr]">
        <div className="hidden flex-col justify-between bg-ink p-9 text-white lg:flex">
          <div>
            <p className="text-sm font-medium text-emerald-300">SnapLink workspace</p>
            <h2 className="mt-3 text-2xl leading-snug font-semibold tracking-tight">
              Every link you share, kept editable and measurable.
            </h2>
          </div>

          <ul className="space-y-3.5 text-sm leading-relaxed text-white/80">
            {accountBenefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 sm:p-9">
          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Sign in</h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Enter your email and password to open your dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="login-email"
              label="Email address"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
            />

            <Input
              id="login-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
            />

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </div>
            )}

            <Button type="submit" size="lg" isLoading={isSubmitting} className="mt-2 w-full">
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-muted">
            New to SnapLink?{" "}
            <Link
              to="/register"
              className="font-medium text-brand-strong underline decoration-brand/35 underline-offset-4 hover:decoration-brand"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
