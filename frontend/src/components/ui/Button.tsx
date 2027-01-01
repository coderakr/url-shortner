import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-brand text-white border border-brand hover:bg-brand-hover hover:border-brand-hover active:scale-[0.98] disabled:bg-brand/55 disabled:border-brand/55",
  secondary:
    "bg-surface text-ink border border-border hover:bg-surface-subtle hover:border-border-strong active:scale-[0.98] disabled:opacity-55",
  subtle:
    "bg-brand-soft text-brand-strong border border-transparent hover:bg-brand/15 active:scale-[0.98] disabled:opacity-55",
  ghost:
    "bg-transparent text-ink-muted border border-transparent hover:bg-surface-subtle hover:text-ink active:scale-[0.98] disabled:opacity-45",
  danger:
    "bg-danger text-white border border-danger hover:bg-danger-hover hover:border-danger-hover active:scale-[0.98] disabled:bg-danger/55 disabled:border-danger/55",
};

const sizeClasses: Record<Size, string> = {
  sm: "min-h-8 px-3 py-1.5 text-xs gap-1.5 rounded-md",
  md: "min-h-10 px-4 py-2 text-sm gap-2 rounded-lg",
  lg: "min-h-11 px-5 py-2.5 text-sm gap-2 rounded-lg",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    isLoading = false,
    className = "",
    disabled,
    type = "button",
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex shrink-0 items-center justify-center font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
});
