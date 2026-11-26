import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/** 0–100 scores map to one of three readings everywhere in the app. */
export function scoreTone(score: number) {
  if (score >= 70) return "positive" as const;
  if (score >= 45) return "neutral" as const;
  return "negative" as const;
}

type Tone = "positive" | "neutral" | "negative" | "accent";

const STROKE: Record<Tone, string> = {
  positive: "rgb(var(--positive))",
  neutral: "rgb(var(--fg-2))",
  negative: "rgb(var(--negative))",
  accent: "rgb(var(--accent))",
};

const TEXT: Record<Tone, string> = {
  positive: "text-positive",
  neutral: "text-fg",
  negative: "text-negative",
  accent: "text-accent",
};

/** Counts up once. Respects reduced motion. */
function useCountUp(target: number, duration = 650) {
  const [value, setValue] = useState(target);
  const frame = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const from = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration]);

  return value;
}

/**
 * The fit score. One solid stroke — no gradient, no glow. This is the moment
 * the screen is built around, so it stays large and quiet.
 */
export function ScoreRing({
  score,
  size = 120,
  thickness = 6,
  label = "fit",
}: {
  score: number;
  size?: number;
  thickness?: number;
  label?: string;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(score)));
  const shown = useCountUp(safe);
  const tone = scoreTone(safe);
  const radius = size / 2 - thickness;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgb(var(--line) / 0.14)" strokeWidth={thickness} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={STROKE[tone]}
          strokeWidth={thickness}
          strokeLinecap="butt"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
        />
      </svg>
      <div className="absolute text-center">
        <span className={cn("tnum font-mono", TEXT[tone])} style={{ fontSize: Math.round(size * 0.26) }}>
          {shown}
        </span>
        <span className="block text-xs text-fg-3">{label}</span>
      </div>
    </div>
  );
}

/** Compact score, set in mono so figures line up down a column. */
export function ScorePill({
  score,
  estimate,
  className,
}: {
  score: number;
  estimate?: boolean;
  className?: string;
}) {
  const tone = scoreTone(score);
  return (
    <span className={cn("tnum font-mono text-sm", TEXT[tone], className)}>
      {estimate && <span className="text-fg-3">~</span>}
      {Math.round(score)}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "accent",
  className,
  height = 4,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  height?: number;
}) {
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-line/12", className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: STROKE[tone] }}
      />
    </div>
  );
}

/**
 * A figure, its label, and what it compares to. No sparkline, no icon —
 * those read as decoration on a stat.
 */
export function Stat({
  label,
  value,
  change,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  change?: string;
  tone?: Tone;
}) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-fg-3">{label}</p>
      <p className={cn("tnum mt-2 font-mono text-2xl leading-none", TEXT[tone])}>{value}</p>
      {change && <p className="mt-2 text-sm text-fg-3">{change}</p>}
    </div>
  );
}

/** Ranked row with a thin bar — the smaller companion to the main chart. */
export function MeterRow({
  label,
  value,
  total,
  tone = "neutral",
}: {
  label: string;
  value: number;
  total: number;
  tone?: Tone;
}) {
  const percent = total ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="truncate text-sm text-fg-2">{label}</span>
        <span className="tnum shrink-0 font-mono text-xs text-fg-3">
          {value}/{total}
        </span>
      </div>
      <ProgressBar value={percent} tone={tone} height={3} />
    </div>
  );
}
