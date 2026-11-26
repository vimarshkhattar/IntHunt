import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  FileSignature,
  MapPin,
  RefreshCw,
  Target,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import { useToast } from "../lib/toast";
import { quickMatch } from "../lib/skills";
import { detectEligibility, splitDescription } from "../lib/jobInsights";
import type { Job, MatchAnalysis } from "../lib/types";
import { copyText, downloadText, slugify } from "../lib/utils";
import { cn } from "../lib/cn";
import { m, AnimatePresence } from "../lib/motion";
import { Button, IconButton } from "./ui/Button";
import { CompanyMark, EmptyState, Segmented } from "./ui/Layout";
import { ScoreRing, ProgressBar, ScorePill } from "./ui/DataViz";
import { TextSkeleton } from "./ui/Skeleton";
import { Tooltip } from "./ui/Overlays";

type Tab = "role" | "match" | "letter";

export function JobDetail({ job, onClose }: { job: Job; onClose: () => void }) {
  const { resume, resumeSkills, requireAccount, isTracked, toggleTracked, recordMatch } = useStore();
  const toast = useToast();

  const [tab, setTab] = useState<Tab>("role");
  const [analysis, setAnalysis] = useState<MatchAnalysis | null>(null);
  const [letter, setLetter] = useState("");
  const [busy, setBusy] = useState<"match" | "letter" | null>(null);
  const [copied, setCopied] = useState(false);

  const jobId = `${job.apply_url}|${job.title}|${job.company}`;

  useEffect(() => {
    setTab("role");
    setAnalysis(null);
    setLetter("");
    setBusy(null);
  }, [jobId]);

  const sections = useMemo(() => splitDescription(job.description), [job.description]);
  const eligibility = useMemo(() => detectEligibility(job.description), [job.description]);
  const estimate = useMemo(
    () => quickMatch(resumeSkills, `${job.title} ${job.description}`),
    [job.description, job.title, resumeSkills],
  );
  const tracked = isTracked(job);

  const needsResume = () => {
    if (resume.has_resume) return false;
    toast.error("Upload a resume first", "Analysis and letters are written from your resume.");
    return true;
  };

  const runMatch = async () => {
    if (!requireAccount("run a full resume analysis") || needsResume()) return;
    setBusy("match");
    setTab("match");
    try {
      const data = await api.matchJob(job, resume.text);
      setAnalysis(data.analysis);
      recordMatch(job, data.analysis);
    } catch (error) {
      toast.error("Analysis failed", error instanceof Error ? error.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const runLetter = async () => {
    if (!requireAccount("draft a cover letter") || needsResume()) return;
    setBusy("letter");
    setTab("letter");
    try {
      const data = await api.coverLetter(job, resume.text);
      setLetter(data.cover_letter);
    } catch (error) {
      toast.error("Draft failed", error instanceof Error ? error.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const copyLetter = async () => {
    if (await copyText(letter)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error("Could not copy", "Select the text and copy it manually.");
    }
  };

  return (
    <div className="flex h-full flex-col bg-surface-1">
      {/* Header */}
      <div className="shrink-0 border-b border-line/12 p-5">
        <div className="flex items-start gap-3.5">
          <CompanyMark name={job.company} size={46} />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-medium leading-snug">{job.title}</h2>
            <p className="mt-0.5 text-base text-fg-2">{job.company}</p>
          </div>
          <IconButton label="Close role details" icon={<X size={18} />} onClick={onClose} className="-mr-2 -mt-1" />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-fg-3">
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={16} />
            {job.location}
          </span>
          {job.salary_display && (
            <span className="inline-flex items-center gap-1.5 text-positive">
              <Wallet size={16} />
              {job.salary_display}
            </span>
          )}
          {estimate && (
            <Tooltip content="Keyword estimate. Run the full analysis for a scored breakdown">
              <span className="inline-flex items-center gap-1.5">
                Quick match <ScorePill score={estimate.score} estimate />
              </span>
            </Tooltip>
          )}
        </div>

        {eligibility.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {eligibility.map((item) => (
              <Tooltip key={item.id} content={`${item.detail} Auto-detected from the posting text.`}>
                <span
                  className={cn("tag text-xs",
                    item.tone === "good" ? "tag-positive" : item.tone === "warn" ? "tag" : "tag-negative",
                  )}
                >
                  {item.label}
                </span>
              </Tooltip>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" size="sm" icon={<Target size={16} />} loading={busy === "match"} onClick={runMatch}>
            Full analysis
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={busy === "letter"}
            onClick={runLetter}
          >
            Cover letter
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={tracked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            className={cn(tracked && "border-accent/40 text-accent")}
            onClick={() => {
              const added = toggleTracked(job);
              toast.info(added ? "Added to tracker" : "Removed from tracker", job.title);
            }}
          >
            {tracked ? "Tracked" : "Track"}
          </Button>
          {job.apply_url && (
            <a
              href={job.apply_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm text-accent hover:bg-accent/10 hover:text-accent"
            >
              Apply
              <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="shrink-0 border-b border-line/12 px-4 py-2.5">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "role", label: "The role" },
            { value: "match", label: analysis ? "Analysis ✓" : "Analysis" },
            { value: "letter", label: letter ? "Letter ✓" : "Letter" },
          ]}
        />
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 scrollbar-slim">
        <AnimatePresence mode="wait">
          <m.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {tab === "role" && (
              <RoleTab sections={sections} applyUrl={job.apply_url} estimate={estimate} />
            )}

            {tab === "match" && (
              <MatchTab analysis={analysis} loading={busy === "match"} onRun={runMatch} jobTitle={job.title} />
            )}

            {tab === "letter" && (
              <LetterTab
                letter={letter}
                loading={busy === "letter"}
                copied={copied}
                onCopy={copyLetter}
                onDownload={() => downloadText(`cover-letter-${slugify(job.company)}.txt`, letter)}
                onRun={runLetter}
              />
            )}
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function RoleTab({
  sections,
  applyUrl,
  estimate,
}: {
  sections: Array<{ heading: string; body: string }>;
  applyUrl: string;
  estimate: ReturnType<typeof quickMatch>;
}) {
  return (
    <div className="space-y-6">
      {estimate && (
        <div className="border-t border-line/12 pt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-fg-3">
              Skill overlap with your resume
            </p>
            <ScorePill score={estimate.score} estimate />
          </div>
          <ProgressBar value={estimate.score} tone={estimate.score >= 70 ? "positive" : estimate.score >= 45 ? "neutral" : "negative"} />
          <div className="mt-3.5 space-y-2.5">
            <SkillRow label="You have" items={estimate.matched} tone="positive" />
            <SkillRow label="Posting wants" items={estimate.missing} tone="neutral" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-fg-3">
            Keyword estimate. Run the full analysis for a reading of the posting
          </p>
        </div>
      )}

      {sections.map((section) => (
        <section key={section.heading}>
          <h3 className="mb-2 text-xs font-medium text-fg-3">
            {section.heading}
          </h3>
          <p className="text-base leading-[1.75] text-fg-2 text-pretty">{section.body}</p>
        </section>
      ))}

      {applyUrl && (
        <a
          href={applyUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          Read the original posting
          <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  );
}

function SkillRow({ label, items, tone }: { label: string; items: string[]; tone: "positive" | "neutral" }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
      <span className="shrink-0 text-xs font-medium text-fg-3">{label}</span>
      {items.map((item) => (
        <span key={item} className={cn("tag px-1.5 py-0.5 text-xs", tone === "positive" && "tag-positive")}>
          {item}
        </span>
      ))}
    </div>
  );
}

function MatchTab({
  analysis,
  loading,
  onRun,
  jobTitle,
}: {
  analysis: MatchAnalysis | null;
  loading: boolean;
  onRun: () => void;
  jobTitle: string;
}) {
  if (loading) {
    return (
      <div>
        <p className="mb-5 inline-flex items-center gap-2 text-sm text-fg-2">
          <RefreshCw size={16} className="animate-spin text-fg-3" />
          Reading the posting against your resume
        </p>
        <TextSkeleton lines={6} />
      </div>
    );
  }

  if (!analysis) {
    return (
      <Prompt
        title="Run the full analysis"
        body="A reading of this posting: fit score, the skills that line up, the gaps, and the edits to make first"
        action={
          <Button variant="primary" size="sm" icon={<Target size={16} />} onClick={onRun}>
            Analyse this role
          </Button>
        }
      />
    );
  }

  const score = Math.round(Number(analysis.match_score ?? 0));
  const matched = analysis.matched_skills ?? [];
  const missing = analysis.missing_skills ?? [];
  const total = matched.length + missing.length;

  return (
    <div className="space-y-7">
      <div className="flex flex-col items-center gap-5 border-t border-line/12 pt-5 sm:flex-row">
        <ScoreRing score={score} size={116} />
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-xs font-medium text-fg-3">Fit for {jobTitle}</p>
          <p className="mt-2 text-base leading-relaxed text-fg-2 text-pretty">
            {analysis.good_fit_summary || "No summary was returned. The skill breakdown below still applies."}
          </p>
          {total > 0 && (
            <div className="mt-3.5">
              <div className="mb-1.5 flex justify-between text-xs text-fg-3">
                <span>Skill coverage</span>
                <span className="tnum">
                  {matched.length}/{total}
                </span>
              </div>
              <ProgressBar value={(matched.length / total) * 100} tone="positive" height={5} />
            </div>
          )}
        </div>
      </div>

      <SkillBlock
        title="Already on your resume"
        items={matched}
        tone="positive"
        empty="No overlapping skills were identified."
      />
      <SkillBlock
        title="Gaps to close"
        items={missing}
        tone="neutral"
        empty="Nothing obvious is missing."
      />

      {!!analysis.resume_improvement_suggestions?.length && (
        <div>
          <h3 className="mb-3 text-xs font-medium text-fg-3">
            Before you apply
          </h3>
          <ol className="space-y-3">
            {analysis.resume_improvement_suggestions.map((item, index) => (
              <li key={item} className="flex gap-3 text-base leading-relaxed text-fg-2">
                <span className="tnum mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-surface-3 text-xs font-medium text-fg">
                  {index + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function SkillBlock({
  title,
  items,
  tone,
  empty,
}: {
  title: string;
  items: string[];
  tone: "positive" | "neutral";
  empty: string;
}) {
  return (
    <div>
      <h3 className="mb-2.5 text-sm text-fg-3">{title}</h3>
      {items.length ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span key={item} className={cn("tag text-xs", tone === "positive" ? "tag-positive" : "tag")}>
              {item}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-fg-3">{empty}</p>
      )}
    </div>
  );
}

function LetterTab({
  letter,
  loading,
  copied,
  onCopy,
  onDownload,
  onRun,
}: {
  letter: string;
  loading: boolean;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onRun: () => void;
}) {
  if (loading) {
    return (
      <div>
        <p className="mb-5 inline-flex items-center gap-2 text-sm text-fg-2">
          Drafting from your resume
        </p>
        <TextSkeleton lines={8} />
      </div>
    );
  }

  if (!letter) {
    return (
      <Prompt
        title="No draft yet"
        body="A first draft from your parsed resume. Rewrite it in your own voice before sending"
        action={
          <Button variant="primary" size="sm" icon={<FileSignature size={16} />} onClick={onRun}>
            Draft a letter
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="sm" icon={copied ? <Check size={16} className="text-positive" /> : <Copy size={16} />} onClick={onCopy}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button size="sm" variant="ghost" icon={<Download size={16} />} onClick={onDownload}>
          Download
        </Button>
        <Button size="sm" variant="ghost" icon={<RefreshCw size={16} />} onClick={onRun}>
          Regenerate
        </Button>
      </div>

      <article className="whitespace-pre-line border-t border-line/12 pt-5 text-base leading-[1.8]">
        {letter}
      </article>

      <p className="mt-4 border-t border-line/12 pt-4 text-xs leading-relaxed text-fg-3">
        Read it once before sending. Add the hiring manager's name if you can find it, and cut any sentence that could sit in a stranger's letter unchanged
      </p>
    </div>
  );
}

function Prompt({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return <EmptyState compact title={title} description={body} action={action} />;
}
