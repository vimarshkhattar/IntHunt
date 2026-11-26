import { ProgressBar } from "../ui/DataViz";

/**
 * Recurring resume gaps as a ranked list — the smaller companion to the main
 * chart, different in kind rather than a second chart of the same size.
 *
 * The model returns descriptive phrases, not short skill tags, and across a
 * handful of analyses most counts are 1, so bars would say nothing. The meter
 * only appears once counts actually vary.
 */
export function GapList({ data, total }: { data: Array<[string, number]>; total: number }) {
  const max = Math.max(...data.map(([, count]) => count), 1);
  const varies = max > 1;

  return (
    <ol className="divide-hairline border-t border-line/12">
      {data.map(([gap, count], index) => (
        <li key={gap} className="flex items-start gap-3 py-3">
          <span className="margin-num mt-0.5 w-5 shrink-0">{String(index + 1).padStart(2, "0")}</span>
          <div className="min-w-0 flex-1">
            <p className="text-base leading-snug text-pretty">{gap}</p>
            {varies && (
              <div className="mt-2 max-w-[12rem]">
                <ProgressBar value={(count / max) * 100} tone="neutral" height={3} />
              </div>
            )}
          </div>
          <span className="tnum shrink-0 whitespace-nowrap font-mono text-xs text-fg-3">
            {count}/{total}
          </span>
        </li>
      ))}
    </ol>
  );
}
