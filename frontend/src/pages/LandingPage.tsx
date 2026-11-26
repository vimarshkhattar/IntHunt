import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  Columns3,
  FileSearch,
  Github,
  Globe2,
  Moon,
  ScanLine,
  Sun,
  Target,
  Zap,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { MeterRow, ProgressBar, ScorePill, ScoreRing } from "../components/ui/DataViz";
import { CompanyMark } from "../components/ui/Layout";
import { Reveal, m } from "../lib/motion";
import type { Theme } from "../lib/theme";
import { cn } from "../lib/cn";
import { useStore } from "../lib/store";

const FEATURES = [
  {
    icon: Globe2,
    title: "Ten countries, one search",
    body: "Live postings from Adzuna across the US, UK, Canada, Australia, India, Germany, France, Netherlands, New Zealand and Singapore",
  },
  {
    icon: Zap,
    title: "Match estimates as you search",
    body: "Each result is scored against your resume as it loads, by weighted keyword overlap computed in the browser",
  },
  {
    icon: Target,
    title: "Deep resume analysis",
    body: "Open a role for a fit score, the skills you already have, the gaps, and the edits to make first",
  },
  {
    icon: FileSearch,
    title: "Cover letters from evidence",
    body: "Drafts are written from your parsed resume, so they cite real projects. Copy, download or rewrite",
  },
  {
    icon: Columns3,
    title: "Application tracker",
    body: "Move roles through shortlisted, applied, interviewing and offer, with notes and dates on each",
  },
  {
    icon: Bot,
    title: "Two AI coaches",
    body: "One for resume wording, one for interview answers. Both read your resume before replying",
  },
];

const STEPS = [
  { title: "Upload your resume", body: "A text-based PDF, parsed once to extract your skill set" },
  { title: "Search a role family", body: "Broad queries surface listings an exact job title never would" },
  { title: "Score, draft, apply", body: "Fit analysis, cover letter and interview prep, all from the same resume" },
];

/** Illustrative figures for the product preview — labelled as a sample, never presented as live data. */
const PREVIEW_ROLES = [
  { title: "Software Engineer Intern", company: "Northwind Labs", score: 86, tags: ["Python", "React", "SQL"] },
  { title: "Data Analytics Intern", company: "Harbor Analytics", score: 71, tags: ["Pandas", "SQL", "Tableau"] },
  { title: "ML Research Intern", company: "Vector Institute", score: 48, tags: ["PyTorch", "NLP"] },
];

export function LandingPage({
  onEnter,
  theme,
  onToggleTheme,
}: {
  onEnter: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const { session, openAuth } = useStore();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* ---------------------------------------------------------------- Nav */}
      <header
        className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300",
          scrolled ? "border-b border-line/12 bg-bg/80 backdrop-blur-xl" : "border-b border-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-container items-center gap-4 px-5 sm:px-8">
          <a href="#/landing" className="flex h-10 shrink-0 items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="currentColor" aria-hidden>
                <path d="M3 18.5 10.5 5l4.2 6.8L18 7.5 21 18.5z" />
              </svg>
            </span>
            <span className="text-base font-medium">Internship Hunter</span>
          </a>

          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {[
              ["Features", "#features"],
              ["How it works", "#how"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="rounded-lg px-3 py-1.5 text-base text-fg-2 transition hover:bg-surface-2 hover:text-fg"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="icon-btn"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {!session && (
              <button
                type="button"
                onClick={openAuth}
                className="hidden px-2 text-base text-fg-2 transition-colors duration-150 hover:text-fg sm:block"
              >
                Sign in
              </button>
            )}
            <Button variant="primary" size="sm" onClick={onEnter} iconRight={<ArrowRight size={16} />}>
              Open app
            </Button>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------------- Hero */}
      <section className="px-5 pb-20 pt-28 sm:px-8 sm:pt-32">
        <div className="mx-auto grid max-w-container items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-normal leading-[1.04] text-balance lg:text-5xl">
              Find the internships your resume can actually win
            </h1>
            <p className="mt-6 max-w-[36rem] text-lg text-fg-2 text-pretty">
              Upload your resume once. Search live postings across ten countries, see how each one
              lines up against your own skills, and leave with a cover letter draft and interview
              questions built from your projects.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" onClick={onEnter}>
                Start searching
              </Button>
              <button
                type="button"
                onClick={() => document.getElementById("how")?.scrollIntoView()}
                className="text-base text-fg-2 underline-offset-4 transition-colors duration-150 hover:text-fg hover:underline"
              >
                How it works
              </button>
            </div>

            <p className="mt-6 font-mono text-xs text-fg-3">
              Free · runs on your own API keys · no account needed to search
            </p>
          </div>

          {/* The product itself, on ruled paper — the one rich moment. */}
          <div className="min-w-0">
            <div className="panel-float ruled overflow-hidden">
              <div className="flex items-center justify-between border-b border-line/12 px-4 py-2.5">
                <span className="font-mono text-xs text-fg-3">find roles · software engineering</span>
                <span className="font-mono text-xs text-fg-3">sample</span>
              </div>

              <div className="divide-hairline">
                {PREVIEW_ROLES.map((role) => (
                  <div key={role.title} className="flex items-center gap-3.5 px-4 py-3.5">
                    <CompanyMark name={role.company} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base">{role.title}</p>
                      <p className="mt-0.5 truncate text-sm text-fg-3">{role.company}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {role.tags.map((tag) => (
                          <span key={tag} className="tag tag-positive text-xs">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="w-24 shrink-0 text-right">
                      <ScorePill score={role.score} estimate />
                      <ProgressBar
                        className="mt-1.5"
                        value={role.score}
                        height={3}
                        tone={role.score >= 70 ? "positive" : role.score >= 45 ? "neutral" : "negative"}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-6 border-t border-line/12 px-4 py-4">
                <ScoreRing score={86} size={92} thickness={5} />
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="text-sm text-fg-3">Resume match · Northwind Labs</p>
                  <MeterRow label="Skills you have" value={7} total={9} tone="positive" />
                  <MeterRow label="Gaps to close" value={2} total={9} tone="neutral" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- Problem */}
      <section className="border-y border-line/12 px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-container">
          <Reveal>
            <h2 className="max-w-2xl font-display text-2xl font-normal text-balance sm:text-3xl">
              The search is not hard because there are no roles. It is hard because nothing tells you
              which ones are worth your time.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {[
              ["One query", "Most students search a single exact job title and conclude the market is empty."],
              ["No signal", "A job board shows fifty listings and zero information about which suit your actual skills."],
              ["Volume over fit", "Forty blind applications take longer than four targeted ones and convert worse."],
            ].map(([title, body], index) => (
              <Reveal key={title} delay={index * 0.08}>
                <div className="border-l-2 border-line/12 pl-4">
                  <h3 className="text-md font-medium">{title}</h3>
                  <p className="mt-1.5 text-base leading-relaxed text-fg-2">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Features */}
      <section id="features" className="scroll-mt-20 px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-container">
          <Reveal>
            <p className="text-sm text-fg-3">What it does</p>
            <h2 className="mt-2 max-w-2xl font-display text-2xl font-normal text-balance sm:text-3xl">
              Everything the search needs, in one place
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal key={feature.title} delay={index * 0.06}>
                  <div className="group block-rule h-full">
                    <div className="flex items-center gap-2.5">
                      <Icon size={16} strokeWidth={1.5} className="shrink-0 text-fg-3" />
                      <h3 className="text-md font-medium">{feature.title}</h3>
                    </div>
                    <p className="mt-2.5 text-base leading-relaxed text-fg-2 text-pretty">
                      {feature.body}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- How it works */}
      <section id="how" className="scroll-mt-20 border-t border-line/12 px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-container">
          <Reveal>
            <p className="text-sm text-fg-3">How it works</p>
            <h2 className="mt-2 font-display text-2xl font-normal sm:text-3xl">Three steps, one resume</h2>
          </Reveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.1}>
                <div className="relative">
                  <span className="tnum font-mono text-xl text-fg-3">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 text-md font-medium">{step.title}</h3>
                  <p className="mt-1.5 text-base leading-relaxed text-fg-2">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <div className="mt-12 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" onClick={onEnter} iconRight={<ArrowRight size={16} />}>
                Open the workspace
              </Button>
              <span className="text-xs text-fg-3">Searching works without an account.</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ----------------------------------------------------------------- CTA */}
      <section className="px-5 sm:px-8">
        <div className="mx-auto max-w-container">
          <Reveal>
            <div className="band text-center">
              <h2 className="font-display text-2xl font-normal text-balance sm:text-3xl">
                Your resume already says what you can do
              </h2>
              <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-fg-2">
                Upload it once and let it pick the roles worth applying to
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button variant="primary" size="lg" onClick={onEnter} iconRight={<ArrowRight size={16} />}>
                  Open the app
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* -------------------------------------------------------------- Footer */}
      <footer className="border-t border-line/12 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-container flex-col gap-3 text-xs text-fg-3 sm:flex-row sm:items-center sm:justify-between">
          <p>Listings from Adzuna · analysis by Groq · auth by Supabase</p>
          <p className="flex items-center gap-1.5">
            <Github size={16} />
            A full-stack project
          </p>
        </div>
      </footer>
    </div>
  );
}
