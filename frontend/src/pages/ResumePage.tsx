import { useMemo, useRef, useState, type DragEvent } from "react";
import {
  Check,
  CloudUpload,
  FileText,
  Loader2,
  RefreshCw,
  ScanLine,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import { useToast } from "../lib/toast";
import { extractSkills, skillGroup, type SkillGroup } from "../lib/skills";
import { cn } from "../lib/cn";
import { m, listVariants, childVariants } from "../lib/motion";
import { Button } from "../components/ui/Button";
import { EmptyState, PageHeader, SectionHeading } from "../components/ui/Layout";
import { MeterRow, ProgressBar, Stat } from "../components/ui/DataViz";
import { AICoach } from "../components/AICoach";

const GROUP_ORDER: SkillGroup[] = ["Languages","Frontend","Backend","Data & ML","Cloud & DevOps","Tools","Business","Design",
];

const CHECKLIST = [
  ["Open with evidence", "Education, then your strongest projects or experience. Recruiters read the top third and decide."],
  ["Lead every bullet with a verb", "Built, shipped, measured, automated — not “responsible for” or “helped with”."],
  ["Put a number in half your bullets", "Users, latency, accuracy, hours saved. A number turns a claim into a fact."],
  ["Group skills by kind", "Languages, frameworks, data, tools. One long comma list is unreadable to humans and parsers."],
  ["Mirror the posting's words", "If three listings want SQL and dashboards, those words belong on page one — if they are true."],
  ["Export a text PDF", "Scanned or image-based PDFs defeat applicant tracking systems and this app's parser."],
];

type UploadStage = "idle" | "uploading" | "parsing" | "analysing";

export function ResumePage() {
  const { resume, setResume, resumeSkills, setResumeSkills, requireAccount, matches } = useStore();
  const toast = useToast();

  const [stage, setStage] = useState<UploadStage>("idle");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const grouped = useMemo(() => {
    const map = new Map<SkillGroup, string[]>();
    for (const skill of resumeSkills) {
      const group = skillGroup(skill);
      if (!group) continue;
      map.set(group, [...(map.get(group) ?? []), skill]);
    }
    return GROUP_ORDER.filter((group) => map.has(group)).map((group) => ({
      group,
      skills: map.get(group) ?? [],
    }));
  }, [resumeSkills]);

  /** Gaps seen across every role the user has analysed, most frequent first. */
  const recurringGaps = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of matches) {
      for (const skill of record.missing) counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [matches]);

  const busy = stage !== "idle";

  const upload = async (file: File) => {
    if (!requireAccount("upload your resume")) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("PDF only", "Export your resume as a PDF and try again.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", "Resumes need to be under 5 MB.");
      return;
    }

    const pending = toast.loading("Uploading resume", file.name);
    setStage("uploading");

    try {
      // Stage labels track the real request rather than a fake progress bar.
      setStage("parsing");
      const data = await api.uploadResume(file);

      setStage("analysing");
      setResume({ has_resume: true, filename: data.filename, characters: data.characters_extracted });

      // Pull the parsed text back so skills are detected locally.
      const status = await api.resumeStatus(true).catch(() => null);
      const detected = status?.text ? extractSkills(status.text) : [];
      setResumeSkills(detected);

      pending.done("Resume ready",
        `${data.characters_extracted.toLocaleString()} characters parsed · ${detected.length} skills detected`,
      );
    } catch (error) {
      pending.fail("Upload failed", error instanceof Error ? error.message : undefined);
    } finally {
      setStage("idle");
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const clear = async () => {
    try {
      setResume(await api.clearResume());
      setResumeSkills([]);
      toast.info("Resume removed", "Matching and letters are paused until you upload another.");
    } catch (error) {
      toast.error("Could not remove resume", error instanceof Error ? error.message : undefined);
    }
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void upload(file);
  };

  return (
    <div className="pb-4">
      <PageHeader
        title="Resume"
        description="Fit scores, cover letters and both coaches read from this file, so a sharper resume lifts all three"
      />

      <input
        id="resume-input"
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      <div className="mt-7 grid gap-x-8 gap-y-8 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-8">
          {/* Upload / active resume */}
          <section>
            <SectionHeading
              n={1} title="Active resume"
              hint={resume.has_resume ? "Read by every analysis" : "Nothing uploaded yet"}
            />

            {resume.has_resume ? (
              <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="border-t border-line/12 pt-5">
                <div className="flex items-start gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-positive/25 bg-positive/10 text-positive">
                    <FileText size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-md font-medium">{resume.filename}</p>
                    <p className="mt-0.5 text-sm text-fg-2">
                      <span className="tnum">{resume.characters.toLocaleString()}</span> characters parsed
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-positive">
                      <Check size={16} />
                      Matching, letters and coaching are active
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    icon={busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                    onClick={() => inputRef.current?.click()}
                    disabled={busy}
                  >
                    Replace
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Trash2 size={16} />} onClick={() => void clear()} className="hover:text-negative">
                    Remove
                  </Button>
                </div>
              </m.div>
            ) : (
              <label
                htmlFor="resume-input"
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(" relative flex cursor-pointer flex-col items-center overflow-hidden rounded-xl border border-dashed px-6 py-14 text-center transition-colors duration-200",
                  dragging ? "scale-[1.01] border-accent bg-accent/5" : "border-line/12 bg-surface-1 hover:border-line/25",
                )}
              >
                <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl border border-line/12 bg-surface-2 text-fg-2">
                  {busy ? <Loader2 size={20} className="animate-spin text-accent" /> : <CloudUpload size={20} />}
                </span>
                <span className="text-md font-medium">
                  {stage === "uploading"
                    ? "Uploading…"
                    : stage === "parsing"
                      ? "Extracting text…"
                      : stage === "analysing"
                        ? "Finding your skills…"
                        : "Drop your resume here"}
                </span>
                <span className="mt-1.5 text-sm text-fg-2">
                  or click to browse · PDF with selectable text · under 5 MB
                </span>

                {busy && (
                  <div className="mt-5 w-full max-w-xs">
                    <ProgressBar
                      value={stage === "uploading" ? 30 : stage === "parsing" ? 65 : 92}
                      height={4}
                    />
                  </div>
                )}
              </label>
            )}
          </section>

          {/* Skill analysis */}
          {resume.has_resume && (
            <section>
              <SectionHeading
                n={2} title="Detected skills"
                hint={
                  resumeSkills.length
                    ? `${resumeSkills.length} recognised across ${grouped.length} areas`
                    : "Nothing recognised from the known skill vocabulary"
                }
              />

              {resumeSkills.length ? (
                <m.div variants={listVariants} initial="initial" animate="animate" className="space-y-4">
                  {grouped.map(({ group, skills }) => (
                    <m.div key={group} variants={childVariants} className="border-t border-line/12 pt-3.5">
                      <div className="mb-2.5 flex items-baseline justify-between gap-3">
                        <h3 className="text-xs font-medium text-fg-3">{group}</h3>
                        <span className="tnum text-xs text-fg-3">{skills.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((skill) => (
                          <span key={skill} className="tag text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </m.div>
                  ))}
                </m.div>
              ) : (
                <div className="border-t border-line/12">
                  <EmptyState
                    compact
                    title="No known skills matched"
                    description="Detection runs against a fixed vocabulary of common technical and business terms. Different wording does not mean a weaker resume"
                  />
                </div>
              )}
            </section>
          )}

          {/* Recurring gaps from real analyses */}
          {recurringGaps.length > 0 && (
            <section>
              <SectionHeading
                n={3} title="Gaps that keep appearing"
                hint={`Across ${matches.length} analysed ${matches.length === 1 ? "role" : "roles"}`}
              />
              <div className="space-y-3.5 border-t border-line/12 pt-4">
                {recurringGaps.map(([skill, count]) => (
                  <MeterRow key={skill} label={skill} value={count} total={matches.length} tone="neutral" />
                ))}
                <p className="pt-1 text-xs leading-relaxed text-fg-3">
                  A skill missing from several target roles is the most useful thing to add next
                </p>
              </div>
            </section>
          )}

          {/* Checklist */}
          <section>
            <SectionHeading n={4} title="Checklist" hint="Six things recruiters notice first" />
            <ol className="divide-hairline border-t border-line/12">
              {CHECKLIST.map(([title, body], index) => (
                <li key={title} className="flex gap-4 py-3.5">
                  <span className="tnum mt-0.5 text-xs font-medium text-fg-3">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-base font-medium">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-fg-2">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Coach */}
        <div className="min-w-0 xl:sticky xl:top-20 xl:self-start">
          <SectionHeading
            title="Resume coach"
            hint={resume.has_resume ? "Answers use your uploaded resume" : "Upload a resume for specific feedback"}
          />
          {!resume.has_resume && (
            <div className="mb-3 flex items-start gap-2.5 rounded-lg border border-line/14/25 bg-fg-3/8 p-3 text-xs leading-relaxed text-fg-2">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-fg-2" />
              Without a resume the coach gives general advice. Upload one for feedback on your own
              bullets and projects.
            </div>
          )}
          <AICoach
            coach="resume"
            title="Resume coach"
            intro="Paste a bullet point, describe a project, or ask what to cut. The coach reads your resume first"
            prompts={["Rewrite my weakest project bullet","What should I cut to fit one page?","Which keywords am I missing for data internships?","How do I describe a class project without overstating it?",
            ]}
            framing={(message) => `Resume improvement question: ${message}`}
            placeholder="How do I make my project bullets stronger?"
            className="h-[min(40rem,calc(100vh-16rem))]"
          />
        </div>
      </div>
    </div>
  );
}
