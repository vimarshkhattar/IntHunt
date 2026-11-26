import type {
  InterviewQuestion,
  Job,
  MatchAnalysis,
  ResumeStatus,
  SearchResponse,
} from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export class ApiError extends Error {}

/** Pulls FastAPI's `detail` out of an error response and keeps vendor names out of the UI. */
async function toError(response: Response): Promise<ApiError> {
  let detail = "";
  try {
    const data = await response.json();
    detail = typeof data.detail === "string" ? data.detail : "";
  } catch {
    detail = "";
  }

  if (!detail) {
    detail =
      response.status === 0 || response.status >= 500
        ? "The backend did not respond. Make sure it is running on port 8000."
        : "Something went wrong. Please try again.";
  }

  return new ApiError(detail.replace(/OpenAI API|OpenAI|Groq API|Groq/g, "the assistant service"));
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(
      "Cannot reach the backend. Start it with `uvicorn main:app --reload --port 8000`.",
    );
  }

  if (!response.ok) {
    throw await toError(response);
  }

  return response.json() as Promise<T>;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** The job fields the backend's analysis endpoints accept. */
function jobPayload(job: Job) {
  return {
    title: job.title,
    company: job.company,
    location: job.location,
    description: job.description,
    apply_url: job.apply_url || null,
  };
}

export const api = {
  baseUrl: API_BASE_URL,

  health: () => request<{ status: string }>("/"),

  resumeStatus: (includeText = false) =>
    request<ResumeStatus>(`/resume-status${includeText ? "?include_text=true" : ""}`),

  uploadResume(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return request<{ message: string; filename: string; characters_extracted: number }>(
      "/upload-resume",
      { method: "POST", body: formData },
    );
  },

  clearResume: () => request<ResumeStatus>("/resume", { method: "DELETE" }),

  searchJobs(params: { query: string; location: string; country: string; maxResults: number }) {
    const search = new URLSearchParams({
      query: params.query,
      location: params.location,
      country: params.country,
      max_results: String(params.maxResults),
    });
    return request<SearchResponse>(`/search-jobs?${search}`);
  },

  matchJob: (job: Job) => postJson<{ analysis: MatchAnalysis }>("/match-job", jobPayload(job)),

  coverLetter: (job: Job) =>
    postJson<{ cover_letter: string }>("/generate-cover-letter", jobPayload(job)),

  chat: (message: string) => postJson<{ answer: string }>("/chat", { message }),

  interviewQuestions: (role: string, jobDescription = "") =>
    postJson<{ questions: InterviewQuestion[] }>("/interview-questions", {
      role,
      job_description: jobDescription,
    }),
};
