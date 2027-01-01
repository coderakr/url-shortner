import type { ReactNode } from "react";

type Tone = "active" | "disabled" | "expired" | "brand";

const toneClasses: Record<Tone, string> = {
  active: "bg-success-soft text-success border-success-border",
  disabled: "bg-surface-subtle text-ink-muted border-border",
  expired: "bg-warning-soft text-warning border-warning-border",
  brand: "bg-brand-soft text-brand-strong border-brand/20",
};

const dotClasses: Record<Tone, string> = {
  active: "bg-success",
  disabled: "bg-ink-subtle",
  expired: "bg-warning",
  brand: "bg-brand",
};

export function Badge({
  tone = "disabled",
  dot = false,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClasses[tone]}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[tone]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}
