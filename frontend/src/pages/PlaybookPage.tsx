import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { useStore } from "../lib/store";
import type { RouteId } from "../lib/nav";
import { cn } from "../lib/cn";
import { m } from "../lib/motion";
import { PageHeader } from "../components/ui/Layout";
import { Button } from "../components/ui/Button";

type Chapter = {
  id: string;
  label: string;
  title: string;
  lead: string;
  sections: Array<{ heading: string; body: string; tryQuery?: string }>;
};

const CHAPTERS: Chapter[] = [
  {
    id: "search",
    label: "Searching",
    title: "Search wide before you search narrow",
    lead: "Most students run one query — their exact dream title — see twelve results and conclude there is nothing out there. The listings exist; the query was too tight.",
    sections: [
      {
        heading: "Search the family, not the title",
        body: "“Software engineering” returns postings that “Software Engineer Intern — Summer 2026” never will, because companies name the same job a dozen different ways. Start with the field, scan what comes back, then narrow.",
        tryQuery: "software engineering",
      },
      {
        heading: "Run the same role in three countries",
        body: "Visa reality aside, comparing the United States, United Kingdom and Canada tells you which titles and tools the field actually uses. That vocabulary goes straight into your resume.",
      },
      {
        heading: "Leave the location blank once",
        body: "A blank location returns remote and hybrid roles that city filters quietly drop. Do one open search per field before you commit to a city.",
      },
      {
        heading: "Treat the top-pick flag as a hint",
        body: "The backend ranks for recognisable employers, listed salary and genuine intern wording. It is a sorting aid, not a verdict — read the posting yourself.",
      },
    ],
  },
  {
    id: "roles",
    label: "Role families",
    title: "Vocabulary that widens your search",
    lead: "If you only know one job title in your field, you only see one slice of the market. These are the words worth trying.",
    sections: [
      {
        heading: "Engineering and data",
        body: "software engineering · backend · frontend · full stack · data science · data analytics · machine learning · data engineering · site reliability · QA automation · cybersecurity · cloud infrastructure · embedded systems",
        tryQuery: "data science",
      },
      {
        heading: "Product and business",
        body: "product management · product analytics · business analyst · operations · strategy · finance · investment banking · corporate development · supply chain · consulting · revenue operations · customer success",
        tryQuery: "product management",
      },
      {
        heading: "Design and communication",
        body: "ux design · product design · ux research · design systems · brand marketing · content strategy · social media · growth marketing · communications · technical writing · video production",
        tryQuery: "ux design",
      },
      {
        heading: "Research and science",
        body: "research assistant · lab assistant · computational biology · bioinformatics · clinical research · materials science · quantitative research · economics research · policy research",
        tryQuery: "research assistant",
      },
    ],
  },
  {
    id: "applying",
    label: "Applying",
    title: "Four strong applications beat forty blind ones",
    lead: "Applications fail in the first ten seconds of reading, not at the interview. Spend your time where that reading happens.",
    sections: [
      {
        heading: "Score before you write",
        body: "Run the full analysis first. If the gaps are things you can fix in a weekend — a course, a small project, a certificate — fix one and reapply later. If they are years of experience, move on without guilt.",
      },
      {
        heading: "Never send the draft as-is",
        body: "A generated letter is a scaffold: it has the structure and the evidence in the right order. Rewrite at least two sentences in your own voice, and delete anything that could sit in a stranger's letter unchanged.",
      },
      {
        heading: "Mirror the posting's language",
        body: "If a listing says “dashboards” and your resume says “data visualisation”, a keyword filter may never see the match. Use their words wherever they are honestly true of your work.",
      },
      {
        heading: "Keep the tracker current",
        body: "Company, role, stage, date. Without it you will lose track by week three, re-apply to the same team, and miss the follow-up window that actually converts.",
      },
    ],
  },
  {
    id: "interviews",
    label: "Interviews",
    title: "Prepare stories, not scripts",
    lead: "Interviewers are testing whether you can explain your own work clearly. That is a rehearsable skill.",
    sections: [
      {
        heading: "Four stories cover most interviews",
        body: "One project you are proud of, one thing that broke, one disagreement you handled, one thing you learned fast. Almost every behavioural question is a doorway into one of these.",
      },
      {
        heading: "Know your own project cold",
        body: "The goal, your specific contribution, the tradeoff you chose and why, and what you would change. Vague ownership — “we built” with no “I” — is the most common reason strong projects land flat.",
      },
      {
        heading: "Say the number out loud",
        body: "“Cut load time from four seconds to under one” lands. “Improved performance” does not. Find the number before the interview, not during it.",
      },
      {
        heading: "Bring two real questions",
        body: "Ask what an intern actually ships, and how feedback works. It reads as genuine interest because it is, and the answers tell you whether to accept.",
      },
    ],
  },
];

export function PlaybookPage({ onNavigate }: { onNavigate: (route: RouteId) => void }) {
  const { setParams } = useStore();
  const [active, setActive] = useState(CHAPTERS[0].id);
  const [progress, setProgress] = useState(0);
  const articleRef = useRef<HTMLDivElement>(null);

  const chapter = useMemo(() => CHAPTERS.find((item) => item.id === active) ?? CHAPTERS[0], [active]);

  useEffect(() => {
    const onScroll = () => {
      const element = articleRef.current;
      if (!element) return;
      const total = element.scrollHeight - window.innerHeight + element.offsetTop;
      setProgress(Math.max(0, Math.min(100, (window.scrollY / Math.max(total, 1)) * 100)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [active]);

  const runSearch = (query: string) => {
    setParams({ query });
    onNavigate("roles");
  };

  return (
    <div className="pb-4">
      {/* Reading progress */}
      <div className="fixed inset-x-0 top-14 z-20 h-0.5 bg-transparent">
        <div
          className="h-full bg-accent transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <PageHeader
        title="Playbook"
        description="The parts of the process no job board explains. Four chapters, about ten minutes"
      />

      <div className="mt-8 grid gap-x-10 gap-y-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Chapters" className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <ul className="-mx-4 flex max-w-full gap-1 overflow-x-auto px-4 pb-2 scrollbar-none sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {CHAPTERS.map((item) => {
              const isActive = active === item.id;
              return (
                <li key={item.id} className="shrink-0 lg:w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setActive(item.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={cn("relative flex w-full min-h-[2.75rem] items-center whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium transition lg:min-h-0 lg:whitespace-normal",
                      isActive ? "bg-surface-2 text-fg" : "text-fg-3 hover:bg-surface-2/60 hover:text-fg-2",
                    )}
                  >
                    {isActive && (
                      <m.span
                        layoutId="chapter-active"
                        className="absolute left-0 top-1/2 hidden h-4 w-[2px] -translate-y-1/2 rounded-r bg-accent lg:block"
                      />
                    )}
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <m.article
          key={chapter.id}
          ref={articleRef}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="min-w-0"
        >
          <h2 className="max-w-reading font-display text-2xl font-medium text-balance">{chapter.title}</h2>
          <p className="mt-3.5 max-w-reading text-lg leading-relaxed text-fg-2 text-pretty">{chapter.lead}</p>

          <div className="divide-hairline mt-8">
            {chapter.sections.map((section) => (
              <section key={section.heading} className="py-6 first:pt-0">
                <h3 className="text-md font-medium">{section.heading}</h3>
                <p className="mt-2 max-w-reading text-base leading-[1.75] text-fg-2 text-pretty">{section.body}</p>
                {section.tryQuery && (
                  <Button
                    size="sm"
                    className="mt-3"
                    onClick={() => runSearch(section.tryQuery!)}
                  >
                    Search “{section.tryQuery}”
                  </Button>
                )}
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line/12 pt-6">
            <div>
              <p className="text-md font-medium">Put it into practice</p>
              <p className="mt-1 text-sm text-fg-2">Run a broad search and shortlist four roles worth real effort</p>
            </div>
            <Button variant="primary" iconRight={<ArrowRight size={16} />} onClick={() => onNavigate("roles")}>
              Find roles
            </Button>
          </div>
        </m.article>
      </div>
    </div>
  );
}
