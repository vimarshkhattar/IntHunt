import { ArrowUpRight, FileCheck2, FileWarning, X } from "lucide-react";
import { ROUTES, ROUTE_GROUPS, type RouteId } from "../lib/nav";
import { useStore } from "../lib/store";
import { cn } from "../lib/cn";
import { m } from "../lib/motion";
import { ProgressBar } from "./ui/DataViz";

export function Sidebar({
  active,
  onNavigate,
  onGoLanding,
  mobileOpen,
  onCloseMobile,
}: {
  active: RouteId;
  onNavigate: (route: RouteId) => void;
  onGoLanding: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { applications, resume, matches } = useStore();

  const counts: Partial<Record<RouteId, number>> = {
    tracker: applications.length || undefined,
  };

  // Simple readiness meter: resume uploaded, a search run, a role tracked, a match scored.
  const steps = [
    resume.has_resume,
    applications.length > 0,
    matches.length > 0,
  ];
  const readiness = Math.round((steps.filter(Boolean).length / steps.length) * 100);

  return (
    <>
      {mobileOpen && (
        <m.button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn("fixed inset-y-0 left-0 z-50 flex w-[16.5rem] flex-col border-r border-line/12 bg-surface-1 transition-transform duration-300 ease-out lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line/12 px-4">
          <button
            type="button"
            onClick={onGoLanding}
            className="group flex min-w-0 items-center gap-2.5 rounded-lg py-1 pr-2 text-left transition"
          >
            <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="currentColor" aria-hidden>
                <path d="M3 18.5 10.5 5l4.2 6.8L18 7.5 21 18.5z" />
              </svg>
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-base font-medium">Internship Hunter</span>
              <span className="block text-xs text-fg-3">Internship search</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="icon-btn lg:hidden"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 scrollbar-slim">
          {ROUTE_GROUPS.map((group) => (
            <div key={group} className="mb-6 last:mb-0">
              <p className="px-2.5 pb-2 pt-1 text-sm text-fg-3">{group}</p>
              {ROUTES.filter((route) => route.group === group).map((route) => {
                const Icon = route.icon;
                const isActive = active === route.id;
                const count = counts[route.id];

                return (
                  <a
                    key={route.id}
                    href={`#/${route.id}`}
                    onClick={() => onNavigate(route.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn("group relative mb-0.5 flex h-9 items-center gap-2.5 rounded-lg px-2.5 transition-colors duration-150",
                      isActive ? "text-fg" : "text-fg-2 hover:bg-surface-2 hover:text-fg",
                    )}
                  >
                    {isActive && (
                      <m.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-lg border border-line/12 bg-surface-2"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <Icon
                      size={16}
                      className={cn("relative z-[1] shrink-0", isActive ? "text-accent" : "text-fg-3 group-hover:text-fg-2")}
                    />
                    <span className="relative z-[1] min-w-0 flex-1">
                      <span className="block truncate text-base font-medium">{route.label}</span>
                    </span>
                    {count !== undefined && (
                      <span className="tnum relative z-[1] font-mono text-xs text-fg-3">
                        {count}
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Readiness footer */}
        <div className="shrink-0 border-t border-line/12 p-3">
          <a
            href="#/resume"
            onClick={() => onNavigate("resume")}
            className="block rounded-lg px-2.5 py-2.5 transition-colors duration-200 hover:bg-surface-2"
          >
            <div className="flex items-center gap-2.5">
              {resume.has_resume ? (
                <FileCheck2 size={16} className="shrink-0 text-positive" />
              ) : (
                <FileWarning size={16} className="shrink-0 text-fg-2" />
              )}
              <p className="min-w-0 flex-1 truncate text-xs font-medium">
                {resume.has_resume ? resume.filename : "No resume uploaded"}
              </p>
              <ArrowUpRight size={16} className="shrink-0 text-fg-3" />
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <ProgressBar value={readiness} tone={readiness === 100 ? "positive" : "accent"} height={4} />
              <span className="tnum shrink-0 text-xs text-fg-3">{readiness}%</span>
            </div>
            <p className="mt-1.5 text-xs text-fg-3">
              {readiness === 100 ? "Workspace ready" : "Setup progress"}
            </p>
          </a>
        </div>
      </aside>
    </>
  );
}
