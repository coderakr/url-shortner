import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { ApiError } from "../api/client";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";

const accountBenefits = [
  "Pick custom aliases for clean, memorable short addresses",
  "Generate downloadable PNG QR codes for print and slides",
  "Track private click counts without storing raw visitor IPs",
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setPasswordError(null);

    if (password.length < 8) {
      setPasswordError("Use at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.getFirstFieldError() ?? err.message);
      } else {
        setError("Unable to create your account. Please try again.");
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
            <p className="text-sm font-medium text-emerald-300">Free account</p>
            <h2 className="mt-3 text-2xl leading-snug font-semibold tracking-tight">
              Manage every short link from a single quiet dashboard.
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
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Create account</h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Set up your workspace to organize and inspect your short links.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="register-name"
              label="Full name"
              type="text"
              autoComplete="name"
              required
              placeholder="Alex Rivera"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
            />

            <Input
              id="register-email"
              label="Email address"
              type="email"
              autoComplete="email"
              required
              placeholder="alex@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
            />

            <Input
              id="register-password"
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="At least 8 characters"
              hint="Minimum 8 characters"
              error={passwordError}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError && e.target.value.length >= 8) {
                  setPasswordError(null);
                }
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
              Create account
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-brand-strong underline decoration-brand/35 underline-offset-4 hover:decoration-brand"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
