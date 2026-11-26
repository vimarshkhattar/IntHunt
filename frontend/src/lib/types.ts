export type Job = {
  title: string;
  company: string;
  location: string;
  description: string;
  apply_url: string;
  salary_display?: string;
  salary_min?: number | null;
  salary_max?: number | null;
  is_featured?: boolean;
  featured_reason?: string;
};

export type MatchAnalysis = {
  match_score?: number;
  matched_skills?: string[];
  missing_skills?: string[];
  good_fit_summary?: string;
  resume_improvement_suggestions?: string[];
};

export type InterviewQuestion = {
  question: string;
  reference_answer: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

/**
 * The resume lives in the browser, not on the server. The API is stateless, so
 * the parsed text is sent with each request that needs it.
 */
export type ResumeStatus = {
  has_resume: boolean;
  filename: string;
  characters: number;
  text: string;
};

export type SearchResponse = {
  count: number;
  jobs: Job[];
  country: string;
  country_name: string;
  max_results: number;
};

export type CoachId = "resume" | "interview";

export const COUNTRIES = [
  { code: "us", name: "United States" },
  { code: "gb", name: "United Kingdom" },
  { code: "ca", name: "Canada" },
  { code: "au", name: "Australia" },
  { code: "in", name: "India" },
  { code: "de", name: "Germany" },
  { code: "fr", name: "France" },
  { code: "nl", name: "Netherlands" },
  { code: "nz", name: "New Zealand" },
  { code: "sg", name: "Singapore" },
] as const;

/** Job key used for saving and de-duplicating across searches. */
export function jobKey(job: Job) {
  return job.apply_url || `${job.title}|${job.company}|${job.location}`;
}
