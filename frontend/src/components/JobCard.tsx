import { Bookmark, BookmarkCheck, MapPin, Wallet } from "lucide-react";
import type { Job } from "../lib/types";
import type { QuickMatch } from "../lib/skills";
import type { Eligibility } from "../lib/jobInsights";
import { cleanText } from "../lib/utils";
import { cn } from "../lib/cn";
import { m } from "../lib/motion";
import { CompanyMark } from "./ui/Layout";
import { ScorePill } from "./ui/DataViz";
import { Tooltip } from "./ui/Overlays";

const ELIGIBILITY_STYLES: Record<Eligibility["tone"], string> = {
  good: "tag-positive",
  warn: "tag",
  bad: "tag-negative",
};

export function JobCard({
  job,
  match,
  eligibility,
  selected,
  tracked,
  onSelect,
  onToggleTrack,
}: {
  job: Job;
  match: QuickMatch | null;
  eligibility: Eligibility[];
  selected: boolean;
  tracked: boolean;
  onSelect: () => void;
  onToggleTrack: () => void;
}) {
  return (
    <m.article
      layout="position"
      className={cn("group relative border-b border-line/12 transition-colors duration-200",
        selected ? "bg-surface-2" : "hover:bg-surface-2/60",
      )}
    >
      {/* Selection reads as an accent rule, not a glowing box. */}
      {selected && <span className="absolute inset-y-0 left-0 w-0.5 bg-accent" />}
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-start gap-3.5 py-4 pl-4 pr-3 text-left"
        aria-pressed={selected}
      >
        <CompanyMark name={job.company} size={44} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-md font-medium leading-snug">{job.title}</h3>
              <p className="mt-0.5 truncate text-sm text-fg-2">{job.company}</p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {job.is_featured && (
                <Tooltip content={job.featured_reason || "Ranked highly by the search"}>
                  <span className="font-mono text-xs text-fg-3">ranked</span>
                </Tooltip>
              )}
              {match ? (
                <Tooltip
                  content={`Quick estimate from keyword overlap — ${match.matched.length} of ${match.required.length} skills named in this posting appear on your resume. Open the role for the full AI analysis.`}
                >
                  <span>
                    <ScorePill score={match.score} estimate />
                  </span>
                </Tooltip>
              ) : null}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-fg-3">
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} />
              <span className="truncate">{job.location}</span>
            </span>
            {job.salary_display && (
              <span className="inline-flex items-center gap-1 text-positive">
                <Wallet size={12} />
                {job.salary_display}
              </span>
            )}
          </div>

          {/* Skill tags: green where the resume already covers it. */}
          {match && match.required.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {match.matched.slice(0, 4).map((skill) => (
                <span key={skill} className="tag tag-positive px-1.5 py-0.5 text-xs">
                  {skill}
                </span>
              ))}
              {match.missing.slice(0, 3).map((skill) => (
                <span key={skill} className="tag px-1.5 py-0.5 text-xs opacity-75">
                  {skill}
                </span>
              ))}
              {match.required.length > 7 && (
                <span className="tag border-transparent bg-transparent px-1 py-0.5 text-xs text-fg-3">
                  +{match.required.length - 7}
                </span>
              )}
            </div>
          )}

          {eligibility.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {eligibility.slice(0, 3).map((item) => (
                <Tooltip key={item.id} content={`${item.detail} Auto-detected from the posting text.`}>
                  <span className={cn("tag px-1.5 py-0.5 text-xs", ELIGIBILITY_STYLES[item.tone])}>
                    {item.label}
                  </span>
                </Tooltip>
              ))}
            </div>
          )}

          <p className="mt-2.5 line-clamp-2 pr-10 text-sm leading-relaxed text-fg-2">
            {cleanText(job.description)}
          </p>
        </div>
      </button>

      {/* Always visible — a hover-only control is unreachable on touch devices. */}
      <button
        type="button"
        onClick={onToggleTrack}
        className={cn("absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-lg transition-colors duration-200",
          tracked
            ? "text-accent hover:bg-accent/10"
            : "text-fg-3 hover:bg-surface-3 hover:text-fg",
        )}
        aria-label={tracked ? `Remove ${job.title} from tracker` : `Save ${job.title} to tracker`}
        title={tracked ? "Remove from tracker" : "Save to tracker"}
      >
        {tracked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
      </button>
    </m.article>
  );
}
