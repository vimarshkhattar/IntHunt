import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * Page title. Sentence case, no greeting, no trailing period.
 * The number in the margin is the signature detail — see SectionHeading.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-normal text-balance">{title}</h1>
        {description && (
          <p className="mt-2 max-w-reading text-base text-fg-2 text-pretty">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/**
 * Signature detail: a rule across the section with its number set in the
 * margin, the way a marked-up page is annotated. `n` is the section number.
 */
export function SectionHeading({
  n,
  title,
  hint,
  actions,
  className,
}: {
  n?: number;
  title: string;
  hint?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 border-t border-line/14 pt-4", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          {n !== undefined && (
            <span className="margin-num mt-1 w-5 shrink-0">{String(n).padStart(2, "0")}</span>
          )}
          <div className="min-w-0">
            <h2 className="text-md font-medium">{title}</h2>
            {hint && <p className="mt-0.5 text-sm text-fg-3">{hint}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** No decorative icon. A short statement and the action that resolves it. */
export function EmptyState({
  title,
  description,
  action,
  className,
  compact,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-start", compact ? "py-8" : "py-12", className)}>
      <h3 className="text-md font-medium">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-reading text-base text-fg-2 text-pretty">{description}</p>
      )}
      {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

/** Quiet segmented control. The active item is a surface step, not a glow. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className,
}: {
  options: Array<{ value: T; label: string; icon?: ReactNode; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn("inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-line/12 p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn("inline-flex items-center gap-1.5 rounded-md font-normal transition-colors duration-150",
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-sm","[@media(pointer:coarse)]:h-10",
              active ? "bg-surface-2 text-fg" : "text-fg-3 hover:text-fg-2",
            )}
          >
            {option.icon}
            {option.label}
            {option.count !== undefined && (
              <span className="tnum font-mono text-xs text-fg-3">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Employer monogram. Neutral on purpose — a different hue per company puts
 * fifty colours on one screen and none of them mean anything.
 */
export function CompanyMark({
  name,
  size = 40,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const letters = (() => {
    const words = name.replace(/[^\w\s]/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "?";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  })();

  return (
    <div
      className={cn("grid shrink-0 place-items-center rounded-md border border-line/12 bg-surface-2 font-mono text-fg-2",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.3) }}
      aria-hidden
    >
      {letters}
    </div>
  );
}
