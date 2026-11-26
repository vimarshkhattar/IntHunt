import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Clock,
  Mic,
  Play,
  RotateCcw,
  Save,
  Wand2,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import { useToast } from "../lib/toast";
import type { InterviewQuestion } from "../lib/types";
import { cn } from "../lib/cn";
import { m, AnimatePresence, listVariants, childVariants } from "../lib/motion";
import { Button } from "../components/ui/Button";
import { EmptyState, PageHeader, SectionHeading, Segmented } from "../components/ui/Layout";
import { ProgressBar, Stat } from "../components/ui/DataViz";
import { Skeleton } from "../components/ui/Skeleton";
import { AICoach } from "../components/AICoach";

/** Shown until the student generates a set from their own resume. */
const STARTER: InterviewQuestion[] = [
  {
    question: "Walk me through a project you are proud of.",
    reference_answer:"Pick the project closest to the role. One sentence of context, then most of the answer on what you personally built and decided, then one concrete result. Finish with what you would do differently.",
  },
  {
    question: "Tell me about a time something broke and you had to fix it.",
    reference_answer:"Situation, task, action, result — keep the first two short. The interviewer is listening for how you narrowed down the cause and what you changed so it would not happen again.",
  },
  {
    question: "Why this team, and why an internship now?",
    reference_answer:"Name something specific about the team's product or problem space, connect it to a skill you are deliberately building, and say what you want to be better at by the end of the summer.",
  },
];

type Mode = "review" | "practice";

export function InterviewPage() {
  const { params, resume, questions, setQuestions, answers, saveAnswer, requireAccount } = useStore();
  const toast = useToast();

  const [role, setRole] = useState(params.query);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>("review");
  const [open, setOpen] = useState<number | null>(0);

  const list = questions.length ? questions : STARTER;
  const answered = useMemo(
    () => list.filter((item) => (answers[item.question] ?? "").trim().length > 40).length,
    [answers, list],
  );

  const generate = async () => {
    if (!requireAccount("generate practice questions")) return;
    if (!resume.has_resume) {
      toast.error("Upload a resume first", "Questions are built from your own projects and experience.");
      return;
    }

    setLoading(true);
    const pending = toast.loading("Building your question set", role || "target role");

    try {
      const data = await api.interviewQuestions(role.trim() || "internship", resume.text);
      setQuestions(data.questions ?? []);
      setOpen(0);
      pending.done("Questions ready", `${data.questions?.length ?? 0} tailored to ${role || "your target role"}`);
    } catch (error) {
      pending.fail("Could not generate questions", error instanceof Error ? error.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-4">
      <PageHeader
        title="Interview"
        description="Generate questions from your resume, answer them out loud, then use the coach to tighten them"
        actions={
          <Segmented<Mode>
            value={mode}
            onChange={setMode}
            options={[
              { value: "review", label: "Review" },
              { value: "practice", label: "Practice", icon: <Mic size={16} /> },
            ]}
          />
        }
      />

      <div className="mt-7 grid gap-x-8 gap-y-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Generator */}
          <div className="border-t border-line/12 pt-4">
            <label htmlFor="target-role" className="label">
              Target role
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="target-role"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="field"
                placeholder="e.g. data analyst intern"
              />
              <Button variant="primary" loading={loading} icon={<Wand2 size={16} />} onClick={() => void generate()}>
                Generate set
              </Button>
            </div>
            {!resume.has_resume && (
              <p className="mt-2.5 text-xs text-fg-3">
                Upload a resume to generate questions that reference your own projects
              </p>
            )}
          </div>

          {/* Progress */}
          {questions.length > 0 && (
            <div className="grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line/14 pt-5 sm:grid-cols-3">
              <Stat label="Questions" value={list.length} />
              <Stat label="Answered" value={answered} tone={answered === list.length ? "positive" : "accent"} />
              <div className="min-w-0">
                <p className="text-sm text-fg-3">Coverage</p>
                <p className="tnum mt-2 font-mono text-2xl leading-none">
                  {Math.round((answered / list.length) * 100)}
                </p>
                <ProgressBar
                  className="mt-3 max-w-[10rem]"
                  value={(answered / list.length) * 100}
                  height={3}
                  tone={answered === list.length ? "positive" : "accent"}
                />
              </div>
            </div>
          )}

          {/* Questions */}
          <section>
            <SectionHeading
              n={1} title={mode === "practice" ? "Practice" : "Question set"}
              hint={
                questions.length
                  ? `Built for ${role || "your target role"}`
                  : "Generic set — generate your own above"
              }
            />

            {loading ? (
              <div className="divide-hairline border-t border-line/12">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="py-4">
                    <Skeleton className="h-4" style={{ width: `${68 + (index % 3) * 10}%` }} />
                  </div>
                ))}
              </div>
            ) : mode === "practice" ? (
              <PracticeMode list={list} answers={answers} onSave={saveAnswer} />
            ) : (
              <m.ol variants={listVariants} initial="initial" animate="animate" className="divide-hairline border-t border-line/12">
                {list.map((item, index) => {
                  const isOpen = open === index;
                  const hasAnswer = (answers[item.question] ?? "").trim().length > 40;

                  return (
                    <m.li key={item.question} variants={childVariants}>
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? null : index)}
                        className="-mx-2 flex w-full items-start gap-3.5 rounded-lg px-2 py-3.5 text-left transition hover:bg-surface-2"
                        aria-expanded={isOpen}
                      >
                        <span
                          className={cn("tnum mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-xs font-medium",
                            hasAnswer ? "bg-positive/15 text-positive" : "bg-surface-3 text-fg-3",
                          )}
                        >
                          {hasAnswer ? <Check size={11} /> : index + 1}
                        </span>
                        <span className="flex-1 text-base font-medium leading-relaxed">{item.question}</span>
                        <ChevronDown
                          size={16}
                          className={cn("mt-0.5 shrink-0 text-fg-3 transition-transform duration-300", isOpen && "rotate-180")}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && item.reference_answer && (
                          <m.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="pb-4 pl-[2.1rem]">
                              <p className="mb-1.5 text-sm text-fg-3">
                                How to shape the answer
                              </p>
                              <p className="max-w-reading text-base leading-relaxed text-fg-2 text-pretty">
                                {item.reference_answer}
                              </p>
                            </div>
                          </m.div>
                        )}
                      </AnimatePresence>
                    </m.li>
                  );
                })}
              </m.ol>
            )}

            {!questions.length && !loading && (
              <p className="mt-3 max-w-reading text-xs leading-relaxed text-fg-3">
                These three are generic. Generate a set and the questions reference your own
                projects, coursework and tools.
              </p>
            )}
          </section>
        </div>

        {/* Coach */}
        <div className="min-w-0 xl:sticky xl:top-20 xl:self-start">
          <SectionHeading title="Interview coach" hint="Draft an answer, get it tightened" />
          <AICoach
            coach="interview"
            title="Interview coach"
            intro="Describe the question you are stuck on, or paste a draft. The coach says what is missing and how to cut it"
            prompts={["Help me answer “tell me about yourself”","My answer rambles — how do I cut it down?","What should I ask at the end of the interview?","How do I talk about a project I did not finish?",
            ]}
            framing={(message) => `Interview preparation question: ${message}`}
            placeholder="How should I open “tell me about yourself”?"
            className="h-[min(40rem,calc(100vh-16rem))]"
          />
        </div>
      </div>
    </div>
  );
}

function PracticeMode({
  list,
  answers,
  onSave,
}: {
  list: InterviewQuestion[];
  answers: Record<string, string>;
  onSave: (question: string, answer: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const timer = useRef<number>(0);

  const current = list[index];

  useEffect(() => {
    setDraft(answers[current.question] ?? "");
    setRevealed(false);
    setSeconds(0);
    setRunning(false);
  }, [answers, current.question]);

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer.current);
  }, [running]);

  const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");

  return (
    <div className="border-t border-line/12 pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="tnum text-xs font-medium text-fg-3">
          Question {index + 1} of {list.length}
        </span>
        <span
          className={cn("tnum inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium",
            running ? "bg-accent/10 text-accent" : "bg-surface-3 text-fg-3",
          )}
        >
          <Clock size={11} />
          {minutes}:{remainder}
        </span>
      </div>

      <ProgressBar value={((index + 1) / list.length) * 100} height={3} className="mb-5" />

      <h3 className="text-lg font-medium leading-snug text-balance">{current.question}</h3>

      <textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={() => !running && setRunning(true)}
        rows={7}
        placeholder="Say it out loud first, then type the version you would give"
        className="field mt-4 resize-none py-3 leading-relaxed"
        aria-label="Your answer"
      />

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-3">
        <span className="tnum">{words} words</span>
        <span className={cn(words > 0 && (words < 90 || words > 260) ? "text-fg-2" : "text-positive")}>
          {words === 0 ? "Aim for 120–220 words" : words < 90 ? "A little short" : words > 260 ? "Likely too long" : "Good length"}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            onSave(current.question, draft);
            setRunning(false);
          }}
          disabled={!draft.trim()}
        >
          Save answer
        </Button>
        <Button size="sm" variant="ghost" icon={running ? <RotateCcw size={16} /> : <Play size={16} />} onClick={() => setRunning(!running)}>
          {running ? "Pause timer" : "Start timer"}
        </Button>
        {current.reference_answer && (
          <Button size="sm" variant="ghost" onClick={() => setRevealed(!revealed)}>
            {revealed ? "Hide guidance" : "Show guidance"}
          </Button>
        )}

        <div className="ml-auto flex gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
            Previous
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIndex(Math.min(list.length - 1, index + 1))}
            disabled={index === list.length - 1}
          >
            Next
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {revealed && current.reference_answer && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-lg border border-accent/20 bg-accent/5 p-3.5">
              <p className="mb-1.5 text-sm text-fg-3">
                How to shape the answer
              </p>
              <p className="text-base leading-relaxed text-fg-2">{current.reference_answer}</p>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
