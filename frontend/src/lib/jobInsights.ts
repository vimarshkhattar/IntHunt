import { cleanText } from "./utils";

/**
 * Signals read directly from the posting text. These are heuristics over
 * free-form text, so the UI labels them as auto-detected rather than
 * presenting them as authoritative.
 */

export type Eligibility = {
  id: string;
  label: string;
  tone: "good" | "warn" | "bad";
  detail: string;
};

const RULES: Array<{ id: string; label: string; tone: Eligibility["tone"]; detail: string; patterns: RegExp[] }> = [
  {
    id: "no-sponsorship",
    label: "No sponsorship",
    tone: "bad",
    detail: "The posting mentions it will not sponsor a work visa.",
    patterns: [
      /\b(not|unable to|cannot|will not|does not)\s+(provide|offer|sponsor)\b[^.]{0,40}\b(sponsor|visa|immigration)/i,
      /\bno\s+(visa\s+)?sponsorship\b/i,
      /\bsponsorship\s+is\s+not\s+(available|offered|provided)\b/i,
    ],
  },
  {
    id: "sponsorship",
    label: "Sponsorship available",
    tone: "good",
    detail: "The posting mentions visa sponsorship may be available.",
    patterns: [/\b(will|can|may)\s+sponsor\b/i, /\bvisa\s+sponsorship\s+(is\s+)?(available|offered|provided)\b/i],
  },
  {
    id: "citizenship",
    label: "Citizenship required",
    tone: "bad",
    detail: "The posting mentions a citizenship or security clearance requirement.",
    patterns: [/\b(us|u\.s\.)\s+citizen(ship)?\b/i, /\bsecurity\s+clearance\b/i, /\bmust be a citizen\b/i],
  },
  {
    id: "remote",
    label: "Remote",
    tone: "good",
    detail: "The posting describes remote or work-from-home arrangements.",
    patterns: [/\b(fully\s+)?remote\b/i, /\bwork\s+from\s+home\b/i, /\bwfh\b/i],
  },
  {
    id: "hybrid",
    label: "Hybrid",
    tone: "good",
    detail: "The posting describes a hybrid on-site and remote schedule.",
    patterns: [/\bhybrid\b/i],
  },
  {
    id: "paid",
    label: "Paid",
    tone: "good",
    detail: "The posting mentions pay, salary or an hourly rate.",
    patterns: [/\bpaid\s+internship\b/i, /\bper\s+hour\b/i, /\bhourly\s+rate\b/i, /\bstipend\b/i],
  },
  {
    id: "unpaid",
    label: "Unpaid",
    tone: "warn",
    detail: "The posting mentions the role is unpaid or for credit only.",
    patterns: [/\bunpaid\b/i, /\bfor\s+(course\s+)?credit\s+only\b/i],
  },
  {
    id: "grad-year",
    label: "Grad year specified",
    tone: "warn",
    detail: "The posting names a graduation year or class standing requirement.",
    patterns: [/\bgraduat(e|ing)\s+in\s+20\d{2}\b/i, /\b(rising\s+)?(junior|senior|sophomore)\b/i, /\bclass\s+of\s+20\d{2}\b/i],
  },
];

export function detectEligibility(description: string): Eligibility[] {
  const text = cleanText(description);
  const found: Eligibility[] = [];

  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(text))) {
      found.push({ id: rule.id, label: rule.label, tone: rule.tone, detail: rule.detail });
    }
  }

  // "No sponsorship" wins over "sponsorship available" when both match.
  if (found.some((item) => item.id === "no-sponsorship")) {
    return found.filter((item) => item.id !== "sponsorship");
  }

  return found;
}

export type DescriptionSection = { heading: string; body: string };

const SECTION_HEADS = [
  ["Responsibilities", /\b(responsibilities|what you.{0,6}ll do|the role|your impact|duties)\b/i],
  ["Requirements", /\b(requirements|qualifications|what we.{0,6}re looking for|you have|basic qualifications|skills)\b/i],
  ["Nice to have", /\b(preferred|nice to have|bonus|plus)\b/i],
  ["Benefits", /\b(benefits|what we offer|perks|compensation)\b/i],
] as const;

/**
 * Adzuna returns one unstructured blob. Split it on sentence boundaries that
 * look like section headings so the detail panel can show something readable.
 */
export function splitDescription(description: string): DescriptionSection[] {
  const text = cleanText(description);
  if (text.length < 200) return [{ heading: "Overview", body: text }];

  const sentences = text.split(/(?<=[.!?])\s+/);
  const sections: DescriptionSection[] = [];
  let current: DescriptionSection = { heading: "Overview", body: "" };

  for (const sentence of sentences) {
    const head = SECTION_HEADS.find(([, pattern]) => pattern.test(sentence.slice(0, 60)));
    if (head && current.body.trim().length > 40) {
      sections.push({ ...current, body: current.body.trim() });
      current = { heading: head[0], body: sentence + " " };
    } else {
      current.body += sentence + " ";
    }
  }

  if (current.body.trim()) sections.push({ ...current, body: current.body.trim() });
  return sections;
}

/** Midpoint of the salary range, for sorting and charts. */
export function salaryValue(job: { salary_min?: number | null; salary_max?: number | null }) {
  const min = Number(job.salary_min) || 0;
  const max = Number(job.salary_max) || 0;
  if (min && max) return (min + max) / 2;
  return max || min || 0;
}
