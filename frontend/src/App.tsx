import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { ROUTES, hashFor, screenFromHash, type RouteId, type Screen } from "./lib/nav";
import { useTheme } from "./lib/theme";
import { StoreProvider } from "./lib/store";
import { ToastProvider } from "./lib/toast";
import { MotionProvider, AnimatePresence, m, pageVariants } from "./lib/motion";
import { TooltipProvider } from "./components/ui/Overlays";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { AuthDialog } from "./components/AuthDialog";
// Routes are split so the initial load ships the shell, not every page's deps
// (Recharts and dnd-kit in particular).
const LandingPage = lazy(() => import("./pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const OverviewPage = lazy(() => import("./pages/OverviewPage").then((m) => ({ default: m.OverviewPage })));
const RolesPage = lazy(() => import("./pages/RolesPage").then((m) => ({ default: m.RolesPage })));
const TrackerPage = lazy(() => import("./pages/TrackerPage").then((m) => ({ default: m.TrackerPage })));
const ResumePage = lazy(() => import("./pages/ResumePage").then((m) => ({ default: m.ResumePage })));
const InterviewPage = lazy(() => import("./pages/InterviewPage").then((m) => ({ default: m.InterviewPage })));
const PlaybookPage = lazy(() => import("./pages/PlaybookPage").then((m) => ({ default: m.PlaybookPage })));

/** Shown while a route chunk loads. Matches the page rhythm so nothing jumps. */
function RouteFallback() {
  return (
    <div className="space-y-6 pt-2">
      <div className="skeleton h-8 w-56" />
      <div className="skeleton h-4 w-96 max-w-full" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-28 rounded-xl" />
        ))}
      </div>
      <div className="skeleton h-64 rounded-xl" />
    </div>
  );
}

function Shell() {
  const { theme, toggle } = useTheme();
  const [screen, setScreen] = useState<Screen>(screenFromHash);
  const [navOpen, setNavOpen] = useState(false);

  // The hash is the router, so browser back/forward and shareable links work.
  useEffect(() => {
    const onHashChange = () => setScreen(screenFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const go = useCallback((next: Screen) => {
    window.location.hash = hashFor(next);
    setScreen(next);
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const navigate = useCallback((route: RouteId) => go({ kind: "app", route }), [go]);
  const goLanding = useCallback(() => go({ kind: "landing" }), [go]);

  if (screen.kind === "landing") {
    return (
      <>
        <Suspense fallback={<div className="min-h-screen" />}>
          <LandingPage onEnter={() => navigate("overview")} theme={theme} onToggleTheme={toggle} />
        </Suspense>
        <AuthDialog />
      </>
    );
  }

  const route = ROUTES.find((item) => item.id === screen.route) ?? ROUTES[0];

  return (
    <div className="min-h-screen">
      <Sidebar
        active={route.id}
        onNavigate={navigate}
        onGoLanding={goLanding}
        mobileOpen={navOpen}
        onCloseMobile={() => setNavOpen(false)}
      />

      <div className="lg:pl-[260px]">
        <TopBar
          route={route}
          theme={theme}
          onToggleTheme={toggle}
          onOpenMobileNav={() => setNavOpen(true)}
          onGoLanding={goLanding}
        />

        <main id="main" className="px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-container">
            <AnimatePresence mode="wait">
              <m.div key={route.id} variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<RouteFallback />}>
                {route.id === "overview" && <OverviewPage onNavigate={navigate} />}
                {route.id === "roles" && <RolesPage />}
                {route.id === "tracker" && <TrackerPage onNavigate={navigate} />}
                {route.id === "resume" && <ResumePage />}
                {route.id === "interview" && <InterviewPage />}
                {route.id === "playbook" && <PlaybookPage onNavigate={navigate} />}
                </Suspense>
              </m.div>
            </AnimatePresence>
          </div>
        </main>

        <footer className="border-t border-line/12 px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-container flex-col gap-1.5 text-xs text-fg-3 sm:flex-row sm:items-center sm:justify-between">
            <p>Listings from Adzuna · analysis by Groq · auth by Supabase</p>
            <p>Always read a posting yourself before applying</p>
          </div>
        </footer>
      </div>

      <AuthDialog />
    </div>
  );
}

export default function App() {
  return (
    <MotionProvider>
      <StoreProvider>
        <ToastProvider>
          <TooltipProvider>
            <Shell />
          </TooltipProvider>
        </ToastProvider>
      </StoreProvider>
    </MotionProvider>
  );
}
