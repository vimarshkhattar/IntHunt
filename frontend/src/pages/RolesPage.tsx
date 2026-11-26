import { useEffect, useMemo, useRef, useState } from "react";
import {
  Filter,
  Info,
  MousePointerClick,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import { useToast } from "../lib/toast";
import { COUNTRIES, jobKey, type Job } from "../lib/types";
import { quickMatch } from "../lib/skills";
import { detectEligibility, salaryValue } from "../lib/jobInsights";
import { cn } from "../lib/cn";
import { m, AnimatePresence, listVariants, childVariants } from "../lib/motion";
import { Button } from "../components/ui/Button";
import { EmptyState, Segmented } from "../components/ui/Layout";
import { JobCardSkeleton } from "../components/ui/Skeleton";
import { Sheet } from "../components/ui/Overlays";
import { JobCard } from "../components/JobCard";
import { JobDetail } from "../components/JobDetail";

type SortKey = "relevance" | "match" | "salary";

const SUGGESTED = ["software engineering","data science","product management","ux design","finance","marketing analytics",
];

export function RolesPage() {
  const {
    params,
    setParams,
    jobs,
    setJobs,
    searched,
    setSearched,
    resumeSkills,
    isTracked,
    toggleTracked,
    recordSearch,
  } = useStore();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("relevance");
  const [onlyTop, setOnlyTop] = useState(false);
  const [onlyPaid, setOnlyPaid] = useState(false);
  const [onlyRemote, setOnlyRemote] = useState(false);
  const [minMatch, setMinMatch] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const queryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (event.key === "/" && !typing) {
        event.preventDefault();
        queryRef.current?.focus();
        queryRef.current?.select();
      }
      if (event.key === "Escape") setSelectedKey(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Each job is enriched once per search, not on every render. */
  const enriched = useMemo(
    () =>
      jobs.map((job) => {
        const match = quickMatch(resumeSkills, `${job.title} ${job.description}`);
        const eligibility = detectEligibility(job.description);
        return { job, match, eligibility, key: jobKey(job) };
      }),
    [jobs, resumeSkills],
  );

  const visible = useMemo(() => {
    let list = enriched;

    if (onlyTop) list = list.filter((item) => item.job.is_featured);
    if (onlyPaid) list = list.filter((item) => Boolean(item.job.salary_display));
    if (onlyRemote) list = list.filter((item) => item.eligibility.some((e) => e.id === "remote" || e.id === "hybrid"));
    if (minMatch > 0) list = list.filter((item) => (item.match?.score ?? 0) >= minMatch);

    if (sort === "match") {
      list = [...list].sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1));
    } else if (sort === "salary") {
      list = [...list].sort((a, b) => salaryValue(b.job) - salaryValue(a.job));
    }

    return list;
  }, [enriched, minMatch, onlyPaid, onlyRemote, onlyTop, sort]);

  const selected = useMemo<Job | null>(
    () => visible.find((item) => item.key === selectedKey)?.job ?? null,
    [selectedKey, visible],
  );

  const activeFilters = [onlyTop, onlyPaid, onlyRemote, minMatch > 0].filter(Boolean).length;
  const scored = enriched.filter((item) => item.match).length;
  // Adzuna truncates descriptions at 500 characters, so some listings carry
  // too little text to estimate from. Say so once rather than per card.
  const thinCoverage = resumeSkills.length > 0 && jobs.length > 0 && scored < jobs.length * 0.6;

  const runSearch = async (overrides?: Partial<typeof params>) => {
    const next = { ...params, ...overrides };
    if (!next.query.trim()) {
      toast.error("Add a role to search", "Try a role family like “data science” rather than one exact title");
      return;
    }

    setParams(next);
    setLoading(true);
    setSelectedKey(null);

    try {
      const data = await api.searchJobs({
        query: next.query,
        location: next.location,
        country: next.country,
        maxResults: next.maxResults,
      });
      const results = data.jobs ?? [];
      setJobs(results);
      setSearched(true);
      recordSearch(next.query, results.length);
      setOnlyTop(false);
      setOnlyPaid(false);
      setOnlyRemote(false);
      setMinMatch(0);

      if (!results.length) toast.info("No matches", "Widen the role wording or clear the location");
    } catch (error) {
      setJobs([]);
      setSearched(true);
      toast.error("Search failed", error instanceof Error ? error.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const filterPanel = (
    <FilterControls
      onlyTop={onlyTop}
      onlyPaid={onlyPaid}
      onlyRemote={onlyRemote}
      minMatch={minMatch}
      maxResults={params.maxResults}
      hasResume={resumeSkills.length > 0}
      onChange={{ setOnlyTop, setOnlyPaid, setOnlyRemote, setMinMatch }}
      onMaxResults={(value) => setParams({ maxResults: value })}
      onReset={() => {
        setOnlyTop(false);
        setOnlyPaid(false);
        setOnlyRemote(false);
        setMinMatch(0);
      }}
    />
  );

  return (
    <div className="pb-4">
      {/* Compact header: keeps the h1 for screen readers and document outline
          without pushing the search bar below the fold. */}
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="font-display text-xl font-medium">Find roles</h1>
        <p className="text-sm text-fg-3">
          Live postings from Adzuna across ten countries. Search a role family, not one exact title
        </p>
      </div>

      {/* Search bar — sticky, compact, the page's primary control. */}
      <div className="sticky top-14 z-20 -mx-4 border-b border-line/12 bg-bg/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch();
          }}
          className="flex flex-col gap-2 lg:flex-row lg:items-center"
        >
          <div className="relative min-w-0 flex-1 lg:max-w-md">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" />
            <input
              ref={queryRef}
              value={params.query}
              onChange={(event) => setParams({ query: event.target.value })}
              className="field pl-10 pr-9"
              placeholder="Role or field"
              aria-label="Role or field"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line/12 px-1.5 py-0.5 font-mono text-xs text-fg-3 lg:block">
              /
            </kbd>
          </div>

          <div className="flex gap-2">
            <input
              value={params.location}
              onChange={(event) => setParams({ location: event.target.value })}
              className="field min-w-0 flex-1 lg:w-40 lg:flex-none"
              placeholder="City or remote"
              aria-label="Location"
            />
            <select
              value={params.country}
              onChange={(event) => void runSearch({ country: event.target.value })}
              className="field min-w-0 flex-1 lg:w-44 lg:flex-none"
              aria-label="Country"
            >
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <Button type="submit" variant="primary" loading={loading} icon={<Search size={16} />} className="flex-1 lg:flex-none">
              Search
            </Button>
            <Button
              type="button"
              variant="secondary"
              className={cn("relative shrink-0 px-3 xl:hidden", activeFilters && "border-accent/40 text-accent")}
              onClick={() => setFiltersOpen(true)}
              aria-label="Filters"
            >
              <SlidersHorizontal size={16} />
              {activeFilters > 0 && (
                <span className="tnum absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-accent text-[0.625rem] font-medium text-accent-ink">
                  {activeFilters}
                </span>
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Results */}
      <div className="grid gap-6 pt-5 xl:grid-cols-[14rem_minmax(0,1fr)] 2xl:grid-cols-[14rem_minmax(0,1fr)_26rem]">
        {/* Filter rail — desktop only */}
        <aside className="hidden xl:block">
          <div className="sticky top-32">{filterPanel}</div>
        </aside>

        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-fg-3">
              {loading ? ("Searching live postings…"
              ) : jobs.length ? (
                <>
                  <span className="tnum font-medium text-fg">{visible.length}</span>{" "}
                  {visible.length === 1 ? "role" : "roles"}
                  {visible.length !== jobs.length && <span className="text-fg-3"> of {jobs.length}</span>}
                </>
              ) : null}
            </p>

            {jobs.length > 0 && (
              <Segmented<SortKey>
                size="sm"
                value={sort}
                onChange={setSort}
                options={[
                  { value: "relevance", label: "Relevance" },
                  ...(resumeSkills.length ? [{ value: "match" as const, label: "Match" }] : []),
                  { value: "salary", label: "Salary" },
                ]}
              />
            )}
          </div>

          {thinCoverage && !loading && (
            <p className="mb-3 flex items-start gap-2 rounded-lg border border-line/12 bg-surface-2 px-3 py-2 text-xs leading-relaxed text-fg-3">
              <Info size={16} className="mt-0.5 shrink-0" />
              <span>
                <span className="tnum font-medium text-fg-2">{scored}</span> of {jobs.length} listings
                had enough detail for a quick match estimate — Adzuna truncates descriptions. Open any
                role to run the full AI analysis on it.
              </span>
            </p>
          )}

          {loading && (
            <div className="border-t border-line/12">
              {Array.from({ length: 6 }).map((_, index) => (
                <JobCardSkeleton key={index} />
              ))}
            </div>
          )}

          {!loading && visible.length > 0 && (
            <m.div variants={listVariants} initial="initial" animate="animate" className="border-t border-line/12">
              {visible.map((item) => (
                <m.div key={item.key} variants={childVariants}>
                  <JobCard
                    job={item.job}
                    match={item.match}
                    eligibility={item.eligibility}
                    selected={item.key === selectedKey}
                    tracked={isTracked(item.job)}
                    onSelect={() => setSelectedKey(item.key)}
                    onToggleTrack={() => {
                      const added = toggleTracked(item.job);
                      toast.info(added ? "Added to tracker" : "Removed from tracker", item.job.title);
                    }}
                  />
                </m.div>
              ))}
            </m.div>
          )}

          {!loading && !visible.length && searched && (
            <div className="border-t border-line/12">
              <EmptyState
                title={jobs.length ? "No roles match these filters" : "No roles came back"}
                description={
                  jobs.length
                    ? "Loosen a filter, or reset them all to see every result"
                    : "Try a broader role, clear the location, or pick a different country"
                }
                action={
                  jobs.length ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setOnlyTop(false);
                        setOnlyPaid(false);
                        setOnlyRemote(false);
                        setMinMatch(0);
                      }}
                    >
                      Reset filters
                    </Button>
                  ) : undefined
                }
              />
            </div>
          )}

          {!loading && !searched && (
            <div className="border-t border-line/12">
              <EmptyState
                title="Start with a role family"
                description="Broad searches surface listings an exact job title never would"
                action={SUGGESTED.map((suggestion) => (
                  <Button key={suggestion} size="sm" onClick={() => void runSearch({ query: suggestion })}>
                    {suggestion}
                  </Button>
                ))}
              />
            </div>
          )}
        </section>

        {/* Detail — inline on very wide screens */}
        <aside className="hidden 2xl:block">
          <div className="sticky top-32 h-[calc(100vh-10rem)]">
            {selected ? (
              <div className="h-full overflow-hidden border-l border-line/12">
                <JobDetail job={selected} onClose={() => setSelectedKey(null)} />
              </div>
            ) : (
              <div className="h-full border-l border-line/12 pl-6">
                <EmptyState
                  title="Select a role"
                  description="Open a listing to read the posting, score it, and draft a letter"
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Detail — sheet below 2xl */}
      <div className="2xl:hidden">
        <Sheet
          open={Boolean(selected)}
          onOpenChange={(open) => !open && setSelectedKey(null)}
          label="Role details"
        >
          {selected && <JobDetail job={selected} onClose={() => setSelectedKey(null)} />}
        </Sheet>
      </div>

      {/* Filters — sheet below xl */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen} label="Filters" side="bottom">
        <div className="flex items-center justify-between border-b border-line/12 px-5 py-3.5">
          <h2 className="text-md font-medium">Filters</h2>
          <button type="button" onClick={() => setFiltersOpen(false)} className="icon-btn" aria-label="Close filters">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-5 scrollbar-slim">{filterPanel}</div>
      </Sheet>
    </div>
  );
}

function FilterControls({
  onlyTop,
  onlyPaid,
  onlyRemote,
  minMatch,
  maxResults,
  hasResume,
  onChange,
  onMaxResults,
  onReset,
}: {
  onlyTop: boolean;
  onlyPaid: boolean;
  onlyRemote: boolean;
  minMatch: number;
  maxResults: number;
  hasResume: boolean;
  onChange: {
    setOnlyTop: (value: boolean) => void;
    setOnlyPaid: (value: boolean) => void;
    setOnlyRemote: (value: boolean) => void;
    setMinMatch: (value: number) => void;
  };
  onMaxResults: (value: number) => void;
  onReset: () => void;
}) {
  const active = onlyTop || onlyPaid || onlyRemote || minMatch > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-3">
          <Filter size={12} />
          Refine
        </p>
        <AnimatePresence>
          {active && (
            <m.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onReset}
              className="text-xs font-medium text-accent hover:underline"
            >
              Reset
            </m.button>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-1">
        <Toggle label="Top picks only" checked={onlyTop} onChange={onChange.setOnlyTop} />
        <Toggle label="Salary listed" checked={onlyPaid} onChange={onChange.setOnlyPaid} />
        <Toggle label="Remote or hybrid" checked={onlyRemote} onChange={onChange.setOnlyRemote} />
      </div>

      {hasResume && (
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label htmlFor="min-match" className="text-xs font-medium text-fg-2">
              Minimum match
            </label>
            <span className="tnum text-xs text-fg-3">{minMatch === 0 ? "Any" : `${minMatch}%+`}</span>
          </div>
          <input
            id="min-match"
            type="range"
            min={0}
            max={90}
            step={10}
            value={minMatch}
            onChange={(event) => onChange.setMinMatch(Number(event.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-3 accent-[rgb(var(--brand))]"
          />
        </div>
      )}

      <div>
        <label htmlFor="max-results" className="mb-2 block text-xs font-medium text-fg-2">
          Results per search
        </label>
        <select
          id="max-results"
          value={maxResults}
          onChange={(event) => onMaxResults(Number(event.target.value))}
          className="field"
        >
          {[25, 50, 75, 100].map((value) => (
            <option key={value} value={value}>
              {value} results
            </option>
          ))}
        </select>
      </div>

      {!hasResume && (
        <p className="rounded-lg border border-line/12 bg-surface-2 p-3 text-xs leading-relaxed text-fg-3">
          Upload a resume to unlock match scores and sorting by match
        </p>
      )}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-surface-2">
      <span className="text-base text-fg-2">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-150",
          checked ? "border-accent bg-accent" : "border-line/14 bg-surface-2",
        )}
      >
        <span
          className={cn(
            "absolute top-[1px] h-[16px] w-[16px] rounded-full transition-transform duration-150",
            checked ? "translate-x-[18px] bg-accent-ink" : "translate-x-[2px] bg-fg-3",
          )}
        />
      </button>
    </label>
  );
}
