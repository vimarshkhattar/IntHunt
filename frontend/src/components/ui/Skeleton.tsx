import type { CSSProperties } from "react";
import { cn } from "../../lib/cn";

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn("skeleton", className)} style={style} />;
}

export function JobCardSkeleton() {
  return (
    <div className="border-b border-line/12 py-4 pl-4 pr-3">
      <div className="flex gap-3.5">
        <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-1/3" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-5 w-16 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-md" />
            <Skeleton className="h-5 w-14 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
      </div>
    </div>
  );
}

export function StatSkeleton() {
  return (
    <div className="py-4">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-3 h-7 w-16" />
      <Skeleton className="mt-3 h-8 w-full" />
    </div>
  );
}

export function TextSkeleton({ lines = 4 }: { lines?: number }) {
  const widths = ["100%", "94%", "98%", "72%", "88%", "80%"];
  return (
    <div className="space-y-2.5">
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className="h-3.5" style={{ width: widths[index % widths.length] }} />
      ))}
    </div>
  );
}
