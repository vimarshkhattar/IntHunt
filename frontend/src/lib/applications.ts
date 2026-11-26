import type { Job } from "./types";

/** Pipeline stages for the application tracker. */
export const STAGES = ["saved", "applied", "interviewing", "offer", "closed"] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_META: Record<Stage, { label: string; tone: string; dot: string }> = {
  saved: { label: "Shortlisted", tone: "text-subtle", dot: "bg-subtle" },
  applied: { label: "Applied", tone: "text-brand", dot: "bg-brand" },
  interviewing: { label: "Interviewing", tone: "text-cyan", dot: "bg-cyan" },
  offer: { label: "Offer", tone: "text-emerald", dot: "bg-emerald" },
  closed: { label: "Closed", tone: "text-rose", dot: "bg-rose" },
};

export type Application = {
  id: string;
  job: Job;
  stage: Stage;
  /** ISO date string. */
  savedAt: string;
  updatedAt: string;
  notes: string;
  /** Deep match score from the Groq analysis, when one has been run. */
  deepScore?: number;
};

export function makeApplication(job: Job, id: string): Application {
  const now = new Date().toISOString();
  return { id, job, stage: "saved", savedAt: now, updatedAt: now, notes: "" };
}

export function daysSince(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

export function relativeDay(iso: string) {
  const days = daysSince(iso);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}
