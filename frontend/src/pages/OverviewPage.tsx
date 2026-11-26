import { Suspense, lazy, useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { useStore } from "../lib/store";
import type { RouteId } from "../lib/nav";
import { STAGE_META, STAGES, relativeDay } from "../lib/applications";
import { skillGroup, type SkillGroup } from "../lib/skills";
import { cn } from "../lib/cn";
import { Button } from "../components/ui/Button";
import { CompanyMark, EmptyState, PageHeader, SectionHeading } from "../components/ui/Layout";
import { ProgressBar, ScorePill, Stat } from "../components/ui/DataViz";
import { GapList } from "../components/charts/GapList";

// The chart is the one rich moment here, so it loads on demand.
const MatchScoreChart = lazy(() =>
  import("../components/charts/Charts").then((m) => ({ default: m.MatchScoreChart })),
);
const SkillRadar = lazy(() =>
  import("../components/charts/Charts").then((m) => ({ default: m.SkillRadar })),
);

const GROUPS: SkillGroup[] = ["Languages", "Frontend", "Backend", "Data & ML", "Cloud & DevOps", "Business"];

export function OverviewPage({ onNavigate }: { onNavigate: (route: RouteId) => void }) {
  const { resume, resumeSkills, jobs, applications, matches, searchHistory } = useStore();

  const avgScore = matches.length
    ? Math.round(matches.reduce((sum, item) => sum + item.score, 0) / matches.length)
    : 0;

  const chartData = useMemo(
    () =>
      [...matches]
        .reverse()
        .slice(-9)
        .map((item) => ({
          name: item.company.length > 11 ? `${item.company.slice(0, 10)}…` : item.company,
          score: item.score,
        })),
    [matches],
  );

  const radarData = useMemo(() => {
    const required = new Map<SkillGroup, number>();
    const covered = new Map<SkillGroup, number>();
    for (const record of matches) {
      for (const skill of record.matched) {
        const group = skillGroup(skill);
        if (!group) continue;
        required.set(group, (required.get(group) ?? 0) + 1);
        covered.set(group, (covered.get(group) ?? 0) + 1);
      }
      for (const skill of record.missing) {
        const group = skillGroup(skill);
        if (!group) continue;
        required.set(group, (required.get(group) ?? 0) + 1);
      }
    }
    return GROUPS.filter((g) => required.get(g)).map((g) => ({
      group: g.replace(" & DevOps", "").replace(" & ML", ""),
      required: required.get(g) ?? 0,
      covered: covered.get(g) ?? 0,
    }));
  }, [matches]);

  const gapData = useMemo<Array<[string, number]>>(() => {
    const counts = new Map<string, number>();
    for (const record of matches) {
      for (const skill of record.missing) counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [matches]);

  const funnel = useMemo(
    () => STAGES.map((stage) => ({ stage, count: applications.filter((i) => i.stage === stage).length })),
    [applications],
  );

  const next = !resume.has_resume
    ? { label: "Upload your resume", hint: "Everything else reads from it", route: "resume" as RouteId }
    : !jobs.length && !searchHistory.length
      ? { label: "Run your first search", hint: "Start with a role family", route: "roles" as RouteId }
      : !applications.length
        ? { label: "Save a few roles", hint: "Keep the ones worth real effort", route: "roles" as RouteId }
        : !matches.length
          ? { label: "Analyse a saved role", hint: "See where your resume falls short", route: "tracker" as RouteId }
          : null;

  return (
    <div className="animate-fade-rise space-y-10 pb-8">
      <PageHeader
        title="Overview"
        description="Built from your own activity: searches you ran, roles you saved, analyses you asked for."
        actions={
          <Button variant="primary" onClick={() => onNavigate("roles")}>
            Find roles
          </Button>
        }
      />

      {next && (
        <button
          type="button"
          onClick={() => onNavigate(next.route)}
          className="group -mx-3 flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left transition-colors duration-150 hover:bg-surface-2"
        >
          <span className="margin-num w-5 shrink-0">→</span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-medium">{next.label}</span>
            <span className="mt-0.5 block text-sm text-fg-3">{next.hint}</span>
          </span>
          <ArrowRight size={16} className="shrink-0 text-fg-3" />
        </button>
      )}

      {/* Figures. Numbers only — a change says what it compares to. */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-8 border-t border-line/14 pt-6 lg:grid-cols-4">
        <Stat
          label="Roles in last search"
          value={jobs.length || "—"}
          change={searchHistory[0] ? `for “${searchHistory[0].query}”` : "no search yet"}
        />
        <Stat
          label="Tracked"
          value={applications.length || "—"}
          change={applications.length ? `${funnel.find((f) => f.stage === "applied")?.count ?? 0} applied` : "nothing saved yet"}
        />
        <Stat
          label="Average fit"
          value={avgScore || "—"}
          tone={!matches.length ? "neutral" : avgScore >= 70 ? "positive" : avgScore >= 45 ? "neutral" : "negative"}
          change={matches.length ? `across ${matches.length} analysed ${matches.length === 1 ? "role" : "roles"}` : "run an analysis"}
        />
        <Stat
          label="Skills on resume"
          value={resumeSkills.length || "—"}
          change={resume.has_resume ? resume.filename : "no resume uploaded"}
        />
      </div>

      {/* One main chart, clearly the biggest thing, with a narrower list beside it. */}
      <section>
        <SectionHeading n={1} title="Fit by role" hint={matches.length ? "Every role you ran a full analysis on" : "Unlocks after your first analysis"} />
        <div className={cn("grid gap-x-10 gap-y-8", matches.length && "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]")}>
          <div className="min-w-0">
            {matches.length ? (
              <Suspense fallback={<div className="skeleton h-[300px]" />}>
                <MatchScoreChart data={chartData} />
              </Suspense>
            ) : (
              <EmptyState
                title="No analyses yet"
                description="Open a role and run the full analysis to start charting your fit."
                action={<Button size="sm" onClick={() => onNavigate("roles")}>Find a role</Button>}
              />
            )}
          </div>

          {gapData.length > 0 && (
            <div className="min-w-0">
              <p className="mb-4 text-sm text-fg-3">Gaps that keep appearing</p>
              <GapList data={gapData} total={matches.length} />
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-2">
        <section className="min-w-0">
          <SectionHeading n={2} title="Skill coverage" hint={radarData.length >= 3 ? "What postings ask for against what you cover" : "Needs three analysed roles"} />
          {radarData.length >= 3 ? (
            <Suspense fallback={<div className="skeleton h-[240px]" />}>
              <SkillRadar data={radarData} />
            </Suspense>
          ) : (
            <p className="text-sm text-fg-3">
              Three or more analysed roles are needed before this says anything useful.
            </p>
          )}
        </section>

        <section className="min-w-0">
          <SectionHeading
            n={3}
            title="Pipeline"
            hint={applications.length ? `${applications.length} tracked` : "Nothing tracked yet"}
            actions={
              applications.length ? (
                <Button size="sm" variant="ghost" onClick={() => onNavigate("tracker")}>
                  Open
                </Button>
              ) : undefined
            }
          />
          {applications.length ? (
            <div className="space-y-4">
              {funnel.map((item, index) => {
                const meta = STAGE_META[item.stage];
                const percent = applications.length ? (item.count / applications.length) * 100 : 0;
                return (
                  <div key={item.stage} className="flex items-center gap-3">
                    <span className="margin-num w-5 shrink-0">{String(index + 1).padStart(2, "0")}</span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <span className="text-sm text-fg-2">{meta.label}</span>
                        <span className="tnum font-mono text-xs text-fg-3">{item.count}</span>
                      </div>
                      <ProgressBar
                        value={percent}
                        height={3}
                        tone={item.stage === "offer" ? "positive" : item.stage === "closed" ? "negative" : "accent"}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              compact
              title="Nothing tracked yet"
              description="Save roles from search and they appear here as a pipeline."
              action={<Button size="sm" onClick={() => onNavigate("roles")}>Find roles</Button>}
            />
          )}
        </section>
      </div>

      {matches.length > 0 && (
        <section>
          <SectionHeading n={4} title="Recent analyses" hint="Newest first" />
          <div className="divide-hairline">
            {matches.slice(0, 5).map((record) => (
              <div key={record.key} className="flex items-center gap-4 py-3">
                <CompanyMark name={record.company} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base">{record.title}</p>
                  <p className="mt-0.5 truncate text-sm text-fg-3">
                    {record.company} · {relativeDay(record.at)}
                  </p>
                </div>
                <div className={cn("hidden w-28 shrink-0 sm:block")}>
                  <ProgressBar
                    value={record.score}
                    height={3}
                    tone={record.score >= 70 ? "positive" : record.score >= 45 ? "neutral" : "negative"}
                  />
                </div>
                <ScorePill score={record.score} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
