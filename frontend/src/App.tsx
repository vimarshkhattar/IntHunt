import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  BadgeDollarSign,
  BriefcaseBusiness,
  ExternalLink,
  FileText,
  Home,
  Lightbulb,
  Loader2,
  MapPin,
  MessageCircle,
  Route,
  Search,
  Send,
  Sparkles,
  Upload,
  UserCircle,
} from "lucide-react";
import { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

const API_BASE_URL = "http://127.0.0.1:8000";

type Job = {
  title: string;
  company: string;
  location: string;
  description: string;
  apply_url: string;
  salary_display?: string;
  is_featured?: boolean;
  featured_reason?: string;
};

type MatchAnalysis = {
  match_score?: number;
  matched_skills?: string[];
  missing_skills?: string[];
  good_fit_summary?: string;
  resume_improvement_suggestions?: string[];
};

type ActiveJobOutput = {
  jobTitle: string;
  analysis?: MatchAnalysis;
  coverLetter?: string;
};

type InterviewQuestion = {
  question: string;
  reference_answer: string;
};

type ChatMessage = {
  role: "student" | "assistant";
  content: string;
};

type BusyAction = {
  type: "match" | "cover";
  index: number;
} | null;

type CoachSection = "resumeTips" | "interviewPrep";

type PageId = "dashboard" | "workflow" | "roleSearch" | "resumeTips" | "interviewPrep";
type InfoPageId = Exclude<PageId, "dashboard">;

const pages: Array<{ id: PageId; label: string; icon: typeof Home }> = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "workflow", label: "How It Works", icon: Route },
  { id: "roleSearch", label: "Find Roles", icon: Search },
  { id: "resumeTips", label: "Resume Tips", icon: Lightbulb },
  { id: "interviewPrep", label: "Interview Prep", icon: MessageCircle },
];

const pageThemeClass: Record<PageId, string> = {
  dashboard: "theme-dashboard",
  workflow: "theme-workflow",
  roleSearch: "theme-role-search",
  resumeTips: "theme-resume",
  interviewPrep: "theme-interview",
};

const countries = [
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
];

function tabSubtitle(page: PageId) {
  const subtitles: Record<PageId, string> = {
    dashboard: "Search and apply",
    workflow: "Step-by-step",
    roleSearch: "Find better fits",
    resumeTips: "Polish your profile",
    interviewPrep: "Practice answers",
  };

  return subtitles[page];
}

function App() {
  const [activePage, setActivePage] = useState<PageId>(() => {
    const hashPage = window.location.hash.replace("#", "") as PageId;
    return pages.some((page) => page.id === hashPage) ? hashPage : "dashboard";
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const [query, setQuery] = useState("software engineering");
  const [location, setLocation] = useState("New York");
  const [country, setCountry] = useState("us");
  const [maxResults, setMaxResults] = useState(50);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [activeOutput, setActiveOutput] = useState<ActiveJobOutput | null>(null);
  const [coachInputs, setCoachInputs] = useState<Record<CoachSection, string>>({
    resumeTips: "",
    interviewPrep: "",
  });
  const [coachMessages, setCoachMessages] = useState<Record<CoachSection, ChatMessage[]>>({
    resumeTips: [
      {
        role: "assistant",
        content: "Ask me how to improve your resume bullets, skills section, project descriptions, or internship keywords.",
      },
    ],
    interviewPrep: [
      {
        role: "assistant",
        content: "Ask me to practice answers, explain interview strategy, or prepare for a specific internship role.",
      },
    ],
  });
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>([]);
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [activeCoach, setActiveCoach] = useState<CoachSection | null>(null);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(() => {
    if (!isSupabaseConfigured) {
      return false;
    }
    return localStorage.getItem("internshipHunterAuthSkipped") !== "true";
  });

  const hasResume = useMemo(() => uploadStatus.includes("successfully"), [uploadStatus]);
  const resumeStatusLabel = hasResume ? "Ready for matching" : resumeFile ? "Selected, not uploaded" : "Upload needed";
  const isSignedIn = Boolean(session);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) {
        setShowAuthModal(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setShowAuthModal(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const openAuthModal = () => {
    if (isSupabaseConfigured) {
      setShowAuthModal(true);
    }
  };

  const skipAuth = () => {
    localStorage.setItem("internshipHunterAuthSkipped", "true");
    setShowAuthModal(false);
  };

  const requireSignIn = (action: string) => {
    if (isSignedIn) {
      return true;
    }

    setError(`Please log in or sign up to ${action}. You can still explore the website and search internships as a guest.`);
    openAuthModal();
    return false;
  };

  const navigateToPage = (page: PageId) => {
    setActivePage(page);
    window.location.hash = page;
  };

  const readError = async (response: Response) => {
    try {
      const data = await response.json();
      const detail = data.detail || "Something went wrong. Please try again.";
      return detail
        .replaceAll("OpenAI API", "The career assistant service")
        .replaceAll("OpenAI", "the model provider")
        .replaceAll("AI", "assistant");
    } catch {
      return "Something went wrong. Please try again.";
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!requireSignIn("upload a resume")) {
      event.target.value = "";
      return;
    }

    setError("");
    setUploadStatus("");
    setResumeFile(event.target.files?.[0] ?? null);
  };

  const handleUpload = async () => {
    if (!requireSignIn("upload a resume")) {
      return;
    }

    if (!resumeFile) {
      setError("Choose a PDF resume before uploading.");
      return;
    }

    setIsUploading(true);
    setError("");
    setUploadStatus("");

    const formData = new FormData();
    formData.append("file", resumeFile);

    try {
      const response = await fetch(`${API_BASE_URL}/upload-resume`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = await response.json();
      setUploadStatus(`${data.message} ${data.characters_extracted} characters extracted.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Resume upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSearching(true);
    setError("");
    setActiveOutput(null);

    try {
      const params = new URLSearchParams({ query, location, country, max_results: String(maxResults) });
      const response = await fetch(`${API_BASE_URL}/search-jobs?${params.toString()}`);

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = await response.json();
      setJobs(data.jobs ?? []);
    } catch (searchError) {
      setJobs([]);
      setError(searchError instanceof Error ? searchError.message : "Internship search failed.");
    } finally {
      setIsSearching(false);
    }
  };

  const matchJob = async (job: Job, index: number) => {
    if (!requireSignIn("match this job")) {
      return;
    }

    setBusyAction({ type: "match", index });
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/match-job`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(job),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = await response.json();
      setActiveOutput({ jobTitle: job.title, analysis: data.analysis });
    } catch (matchError) {
      setError(matchError instanceof Error ? matchError.message : "Match analysis failed.");
    } finally {
      setBusyAction(null);
    }
  };

  const generateCoverLetter = async (job: Job, index: number) => {
    if (!requireSignIn("generate a cover letter")) {
      return;
    }

    setBusyAction({ type: "cover", index });
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/generate-cover-letter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(job),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = await response.json();
      setActiveOutput({ jobTitle: job.title, coverLetter: data.cover_letter });
    } catch (coverError) {
      setError(coverError instanceof Error ? coverError.message : "Cover letter generation failed.");
    } finally {
      setBusyAction(null);
    }
  };

  const sendCoachMessage = async (event: FormEvent<HTMLFormElement>, section: CoachSection) => {
    event.preventDefault();
    const message = coachInputs[section].trim();

    if (!message) {
      return;
    }

    if (!requireSignIn("use the coach")) {
      return;
    }

    setCoachInputs((current) => ({ ...current, [section]: "" }));
    setActiveCoach(section);
    setError("");
    setCoachMessages((current) => ({
      ...current,
      [section]: [...current[section], { role: "student", content: message }],
    }));

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: section === "resumeTips" ? `Resume improvement question: ${message}` : `Interview preparation question: ${message}`,
        }),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = await response.json();
      setCoachMessages((current) => ({
        ...current,
        [section]: [...current[section], { role: "assistant", content: data.answer }],
      }));
    } catch (chatError) {
      setError(chatError instanceof Error ? chatError.message : "Career coach failed to answer.");
    } finally {
      setActiveCoach(null);
    }
  };

  const generateInterviewQuestions = async () => {
    if (!requireSignIn("generate interview questions")) {
      return;
    }

    setIsGeneratingQuestions(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/interview-questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: query }),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = await response.json();
      setInterviewQuestions(data.questions ?? []);
    } catch (questionError) {
      setError(questionError instanceof Error ? questionError.message : "Interview question generation failed.");
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  return (
    <main
      className={`animated-shell ${pageThemeClass[activePage]} relative min-h-screen overflow-hidden px-4 py-6 text-slate-100 sm:px-6 lg:px-8`}
    >
      <div className="ambient-grid" />
      {showAuthModal && !isSignedIn && <AuthControls variant="modal" session={session} onOpenModal={openAuthModal} onSkip={skipAuth} />}
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="animate-rise flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="animate-float mb-3 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-3 py-1 text-sm text-teal-100 shadow-glow">
              <Sparkles className="h-4 w-4 animate-pulse-soft" />
              Guided internship workflow
            </div>
            <h1 className="text-3xl font-semibold tracking-normal text-white sm:text-5xl">
              Internship Hunter Agent
            </h1>
            <p className="mt-3 max-w-3xl text-base text-slate-300 sm:text-lg">
              Find internships, analyze fit, and prepare personalized applications faster.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end xl:flex-row">
            <div className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300 shadow-glow">
              Resume status:{" "}
              <span className={hasResume ? "font-medium text-teal-200" : "font-medium text-amber-200"}>
                {resumeStatusLabel}
              </span>
            </div>

            <AuthControls variant="header" session={session} onOpenModal={openAuthModal} />
          </div>
        </header>

        <nav className="motion-panel animate-rise grid gap-3 rounded-lg border border-white/10 bg-slate-950/60 p-3 shadow-2xl sm:grid-cols-2 lg:grid-cols-5">
          {pages.map((page) => {
            const Icon = page.icon;
            const isActive = activePage === page.id;

            return (
              <button
                key={page.id}
                type="button"
                onClick={() => navigateToPage(page.id)}
                className={`tab-button flex min-h-20 items-center gap-3 rounded-lg px-4 py-4 text-left text-sm font-semibold transition hover:-translate-y-0.5 ${
                  isActive
                    ? "active-tab bg-white text-slate-950 shadow-glow"
                    : "border border-white/10 bg-white/[0.03] text-slate-300 hover:border-teal-300/40 hover:text-white"
                }`}
              >
                <span className={`rounded-lg p-2 ${isActive ? "bg-slate-950/10" : "bg-white/[0.06]"}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-base">{page.label}</span>
                  <span className={`mt-1 block text-xs font-medium ${isActive ? "text-slate-700" : "text-slate-500"}`}>
                    {tabSubtitle(page.id)}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        {activePage === "dashboard" && error && (
          <div className="animate-rise rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {error}
          </div>
        )}

        {activePage === "dashboard" ? (
          <>
        <section className="motion-panel animate-rise rounded-lg border border-cyan-300/20 bg-slate-950/70 p-5 shadow-2xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-3">
              <div className="h-fit rounded-lg bg-cyan-300/10 p-2 text-cyan-200">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Questions while applying?</h2>
                <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-300">
                  Use the chatbots inside <span className="font-semibold text-emerald-200">Resume Tips</span> and{" "}
                  <span className="font-semibold text-indigo-200">Interview Prep</span> to ask anything about improving
                  your resume, explaining projects, preparing answers, or getting clearer on internship applications.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => navigateToPage("resumeTips")}
                className="rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:-translate-y-0.5 hover:bg-emerald-300/20"
              >
                Open Resume Coach
              </button>
              <button
                type="button"
                onClick={() => navigateToPage("interviewPrep")}
                className="rounded-lg border border-indigo-300/30 bg-indigo-300/10 px-4 py-2.5 text-sm font-semibold text-indigo-100 transition hover:-translate-y-0.5 hover:bg-indigo-300/20"
              >
                Open Interview Coach
              </button>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="motion-panel dashboard-card animate-rise rounded-lg border border-white/10 bg-slate-950/70 p-5 shadow-2xl">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-teal-400/10 p-2 text-teal-200">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Resume Upload</h2>
                <p className="text-sm text-slate-400">PDF resumes work best when they contain selectable text.</p>
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-600 bg-slate-900/70 px-4 py-8 text-center transition hover:-translate-y-0.5 hover:border-teal-300/70 hover:bg-slate-900">
              <FileText className="mb-3 h-8 w-8 text-teal-200" />
              <span className="text-sm font-medium text-white">
                {resumeFile ? resumeFile.name : "Choose PDF resume"}
              </span>
              <span className="mt-1 text-xs text-slate-400">
                {isSignedIn ? "Upload once, then match every internship." : "Log in to upload and match your resume."}
              </span>
              <input type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} disabled={!isSignedIn} />
            </label>

            <button
              type="button"
              onClick={handleUpload}
              disabled={isUploading || !isSignedIn}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {isUploading ? "Uploading resume" : isSignedIn ? "Upload Resume" : "Log in to Upload"}
            </button>

            {uploadStatus && (
              <p className="mt-3 rounded-lg border border-teal-300/20 bg-teal-300/10 px-3 py-2 text-sm text-teal-100">
                {uploadStatus}
              </p>
            )}
          </div>

          <form
            onSubmit={handleSearch}
            className="motion-panel dashboard-card animate-rise rounded-lg border border-white/10 bg-slate-950/70 p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-200">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Internship Search</h2>
                <p className="text-sm text-slate-400">Search real internships from Adzuna.</p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-[1fr_0.75fr_0.65fr_0.42fr_auto]">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-300">Role</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-teal-300"
                  placeholder="Data science, product, software"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-300">Location</span>
                <input
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-teal-300"
                  placeholder="Remote, New York, Boston"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-300">Country</span>
                <select
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-teal-300"
                >
                  {countries.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-300">Results</span>
                <select
                  value={maxResults}
                  onChange={(event) => setMaxResults(Number(event.target.value))}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-teal-300"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={75}>75</option>
                  <option value={100}>100</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={isSearching}
                className="mt-0 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 md:mt-7"
              >
                {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Search
              </button>
            </div>
          </form>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.08fr_0.92fr]">
          <div className="motion-panel animate-rise rounded-lg border border-white/10 bg-slate-950/60 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-white">Internship Results</h2>
                <p className="text-sm text-slate-400">
                  {jobs.length ? `${jobs.length} opportunities found` : "Search results will appear here."}
                </p>
              </div>
              <BriefcaseBusiness className="h-5 w-5 text-slate-400" />
            </div>

            <div className="grid gap-4">
              {jobs.map((job, index) => (
                <article
                  key={`${job.title}-${job.company}-${index}`}
                  className={`job-card dashboard-card animate-rise rounded-lg border bg-slate-900/80 p-4 ${
                    job.is_featured ? "border-teal-300/40 shadow-glow" : "border-white/10"
                  }`}
                  style={{ animationDelay: `${Math.min(index * 60, 420)}ms` }}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-white">{job.title}</h3>
                        {job.is_featured && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/30 bg-teal-300/10 px-2.5 py-1 text-xs font-semibold text-teal-100">
                            <Sparkles className="h-3.5 w-3.5" />
                            Top opportunity
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-300">
                        <span>{job.company}</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-4 w-4 text-teal-200" />
                          {job.location}
                        </span>
                        {job.salary_display && (
                          <span className="inline-flex items-center gap-1 text-emerald-200">
                            <BadgeDollarSign className="h-4 w-4" />
                            {job.salary_display}
                          </span>
                        )}
                      </div>
                      {job.is_featured && job.featured_reason && (
                        <p className="mt-2 text-xs font-medium text-teal-100">{job.featured_reason}</p>
                      )}
                    </div>
                    {job.apply_url && (
                      <a
                        href={job.apply_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-teal-100 transition hover:-translate-y-0.5 hover:border-teal-300/60 hover:bg-teal-300/10"
                      >
                        Apply
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">{job.description}</p>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => matchJob(job, index)}
                      disabled={!!busyAction || !isSignedIn}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyAction?.type === "match" && busyAction.index === index ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      {isSignedIn ? "Match This Job" : "Log in to Match"}
                    </button>
                    <button
                      type="button"
                      onClick={() => generateCoverLetter(job, index)}
                      disabled={!!busyAction || !isSignedIn}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyAction?.type === "cover" && busyAction.index === index ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                      {isSignedIn ? "Generate Cover Letter" : "Log in for Cover Letter"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-5">
            <aside className="motion-panel animate-rise rounded-lg border border-white/10 bg-slate-950/70 p-5">
              <h2 className="text-xl font-semibold text-white">Application Workspace</h2>
              <p className="mt-1 text-sm text-slate-400">Analysis and cover letters appear after selecting a job.</p>

              {!activeOutput && (
                <div className="mt-5 rounded-lg border border-dashed border-slate-700 bg-slate-900/70 p-5 text-sm leading-6 text-slate-400">
                  Upload a resume, search internships, then use the action buttons on a job card.
                </div>
              )}

              {activeOutput?.analysis && (
                <div className="mt-5 space-y-4">
                  <div className="rounded-lg border border-teal-300/20 bg-teal-300/10 p-4">
                    <p className="text-sm text-teal-100">Match score</p>
                    <p className="mt-1 text-4xl font-semibold text-white">
                      {activeOutput.analysis.match_score ?? "N/A"}
                      <span className="text-lg text-slate-300">/100</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-300">{activeOutput.jobTitle}</p>
                  </div>

                  <InfoList title="Matched skills" items={activeOutput.analysis.matched_skills} />
                  <InfoList title="Missing skills" items={activeOutput.analysis.missing_skills} />
                  <InfoList title="Resume suggestions" items={activeOutput.analysis.resume_improvement_suggestions} />

                  {activeOutput.analysis.good_fit_summary && (
                    <div className="rounded-lg border border-white/10 bg-slate-900/80 p-4">
                      <h3 className="font-semibold text-white">Why you are a good fit</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-300">{activeOutput.analysis.good_fit_summary}</p>
                    </div>
                  )}
                </div>
              )}

              {activeOutput?.coverLetter && (
                <div className="mt-5 rounded-lg border border-white/10 bg-slate-900/80 p-4">
                  <p className="text-sm text-slate-400">{activeOutput.jobTitle}</p>
                  <h3 className="mt-1 font-semibold text-white">Generated cover letter</h3>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">{activeOutput.coverLetter}</p>
                </div>
              )}
            </aside>

            <aside className="motion-panel animate-rise rounded-lg border border-cyan-300/20 bg-slate-950/80 p-5 shadow-glow">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-200">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">Need more clarity?</h2>
                  <p className="text-sm text-slate-400">Use the focused coaches in the learning tabs.</p>
                </div>
              </div>

              <div className="grid gap-3">
                <button
                  type="button"
                  onClick={() => navigateToPage("resumeTips")}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-sm text-slate-200 transition hover:-translate-y-0.5 hover:border-emerald-300/50 hover:bg-emerald-300/10"
                >
                  Resume Tips has a coach for bullet points, keywords, and project descriptions.
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage("interviewPrep")}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-sm text-slate-200 transition hover:-translate-y-0.5 hover:border-indigo-300/50 hover:bg-indigo-300/10"
                >
                  Interview Prep can generate practice questions from your resume and target role.
                </button>
              </div>
            </aside>
          </div>
        </section>
          </>
        ) : (
          <InfoPage
            page={activePage as InfoPageId}
            navigateToPage={navigateToPage}
            targetRole={query}
            hasResume={hasResume}
            coachInputs={coachInputs}
            coachMessages={coachMessages}
            activeCoach={activeCoach}
            onCoachInputChange={(section, value) => setCoachInputs((current) => ({ ...current, [section]: value }))}
            onCoachSubmit={sendCoachMessage}
            interviewQuestions={interviewQuestions}
            isGeneratingQuestions={isGeneratingQuestions}
            onGenerateInterviewQuestions={generateInterviewQuestions}
          />
        )}
      </div>
    </main>
  );
}


function AuthControls({
  variant,
  session,
  onOpenModal,
  onSkip,
}: {
  variant: "header" | "modal";
  session: Session | null;
  onOpenModal: () => void;
  onSkip?: () => void;
}) {
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const validateAuthForm = () => {
    if (!authEmail.trim() || !authPassword) {
      setAuthError("Enter an email and password first.");
      return false;
    }

    if (authPassword.length < 6) {
      setAuthError("Password should be at least 6 characters.");
      return false;
    }

    return true;
  };

  const signUpWithEmail = async () => {
    if (!supabase || !validateAuthForm()) {
      return;
    }

    setIsAuthBusy(true);
    setAuthError("");
    setAuthMessage("");
    const { error } = await supabase.auth.signUp({
      email: authEmail.trim(),
      password: authPassword,
    });

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthMessage("Account created. Check your email if confirmation is required.");
    }
    setIsAuthBusy(false);
  };

  const logInWithEmail = async () => {
    if (!supabase || !validateAuthForm()) {
      return;
    }

    setIsAuthBusy(true);
    setAuthError("");
    setAuthMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword,
    });

    if (error) {
      setAuthError(error.message);
    }
    setIsAuthBusy(false);
  };

  const signOut = async () => {
    if (!supabase) {
      return;
    }

    setAuthError("");
    setAuthMessage("");
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(error.message);
    }
    setIsMenuOpen(false);
  };

  if (!isSupabaseConfigured) {
    if (variant === "modal") {
      return null;
    }

    return (
      <div className="rounded-lg border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100 shadow-glow">
        Add <span className="font-semibold">VITE_SUPABASE_URL</span> and{" "}
        <span className="font-semibold">VITE_SUPABASE_ANON_KEY</span> to enable email login.
      </div>
    );
  }

  if (variant === "modal" && session) {
    return null;
  }

  if (variant === "modal") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 backdrop-blur-sm">
        <div className="animate-rise w-full max-w-md rounded-lg border border-teal-300/20 bg-slate-950 p-6 shadow-2xl shadow-teal-950/40">
          <div className="mb-5">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-3 py-1 text-sm font-medium text-teal-100">
              <Sparkles className="h-4 w-4" />
              Welcome
            </div>
            <h2 className="text-2xl font-semibold text-white">Sign in to Internship Hunter Agent</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Create an account or log in to upload your resume, match jobs, and generate application materials.
            </p>
          </div>
          <AuthForm
            authEmail={authEmail}
            authPassword={authPassword}
            authMessage={authMessage}
            authError={authError}
            isAuthBusy={isAuthBusy}
            setAuthEmail={setAuthEmail}
            setAuthPassword={setAuthPassword}
            logInWithEmail={logInWithEmail}
            signUpWithEmail={signUpWithEmail}
            layout="modal"
          />
          <button
            type="button"
            onClick={onSkip}
            className="mt-4 w-full rounded-lg border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:-translate-y-0.5 hover:border-teal-300/40 hover:bg-white/[0.06]"
          >
            Skip for now and explore
          </button>
          <p className="mt-3 text-center text-xs leading-5 text-slate-500">
            Guests can browse tabs and search internships. Resume upload, matching, cover letters, and coaches require login.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => (session ? setIsMenuOpen((current) => !current) : onOpenModal())}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-100 shadow-glow transition hover:-translate-y-0.5 hover:border-teal-300/50 hover:bg-white/[0.08]"
        aria-label={session ? "Account settings" : "Log in or sign up"}
        title={session ? "Account settings" : "Log in or sign up"}
      >
        <UserCircle className="h-6 w-6" />
      </button>

      {session && isMenuOpen && (
        <div className="absolute right-0 z-40 mt-3 w-72 rounded-lg border border-white/10 bg-slate-950 p-4 shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Account</p>
          <p className="mt-2 truncate text-sm font-medium text-slate-100">{session.user.email || "Signed in"}</p>
          <button
            type="button"
            onClick={signOut}
            className="mt-4 w-full rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:-translate-y-0.5 hover:border-teal-300/40 hover:bg-white/[0.06]"
          >
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}

function AuthForm({
  authEmail,
  authPassword,
  authMessage,
  authError,
  isAuthBusy,
  setAuthEmail,
  setAuthPassword,
  logInWithEmail,
  signUpWithEmail,
  layout,
}: {
  authEmail: string;
  authPassword: string;
  authMessage: string;
  authError: string;
  isAuthBusy: boolean;
  setAuthEmail: (value: string) => void;
  setAuthPassword: (value: string) => void;
  logInWithEmail: () => void;
  signUpWithEmail: () => void;
  layout: "header" | "modal";
}) {
  const isModal = layout === "modal";

  return (
    <div>
      <div className={isModal ? "grid gap-3" : "grid gap-2 sm:grid-cols-[1fr_0.85fr_auto_auto] sm:items-center"}>
        <input
          type="email"
          value={authEmail}
          onChange={(event) => setAuthEmail(event.target.value)}
          className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-teal-300"
          placeholder="Email"
        />
        <input
          type="password"
          value={authPassword}
          onChange={(event) => setAuthPassword(event.target.value)}
          className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-teal-300"
          placeholder="Password"
        />
        <button
          type="button"
          onClick={logInWithEmail}
          disabled={isAuthBusy}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:-translate-y-0.5 hover:border-teal-300/40 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Log In
        </button>
        <button
          type="button"
          onClick={signUpWithEmail}
          disabled={isAuthBusy}
          className="rounded-lg bg-teal-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-teal-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Sign Up
        </button>
      </div>
      {authMessage && <p className="mt-2 max-w-lg text-xs text-teal-100">{authMessage}</p>}
      {authError && <p className="mt-2 max-w-lg text-xs text-red-200">{authError}</p>}
    </div>
  );
}

function InfoPage({
  page,
  navigateToPage,
  targetRole,
  hasResume,
  coachInputs,
  coachMessages,
  activeCoach,
  onCoachInputChange,
  onCoachSubmit,
  interviewQuestions,
  isGeneratingQuestions,
  onGenerateInterviewQuestions,
}: {
  page: InfoPageId;
  navigateToPage: (page: PageId) => void;
  targetRole: string;
  hasResume: boolean;
  coachInputs: Record<CoachSection, string>;
  coachMessages: Record<CoachSection, ChatMessage[]>;
  activeCoach: CoachSection | null;
  onCoachInputChange: (section: CoachSection, value: string) => void;
  onCoachSubmit: (event: FormEvent<HTMLFormElement>, section: CoachSection) => void;
  interviewQuestions: InterviewQuestion[];
  isGeneratingQuestions: boolean;
  onGenerateInterviewQuestions: () => void;
}) {
  const content = {
    workflow: {
      eyebrow: "How it works",
      title: "From resume upload to stronger applications",
      body:
        "The workflow is built around the way students actually apply: upload a resume, search broadly, shortlist roles, then use guided feedback to improve each application. Start wide, compare opportunities, and focus your time on roles where your projects and skills can stand out.",
      cards: [
        ["1. Upload resume", "Use a clean text-based PDF so your education, skills, projects, and experience can be read correctly."],
        ["2. Search broadly", "Try role families like software, product, finance, marketing, analytics, design, research, or operations."],
        ["3. Shortlist quickly", "Use the top-opportunity badges, salary signals, company names, and descriptions to narrow your list."],
        ["4. Apply intentionally", "Generate a focused match review and cover-letter draft for the roles that deserve real effort."],
      ],
    },
    roleSearch: {
      eyebrow: "Find roles",
      title: "Search beyond one title and discover better matches",
      body:
        "Students often miss good internships because they search only one exact job title. This page helps you think in role clusters, so the dashboard can surface a broader and more useful set of opportunities.",
      cards: [
        ["Technical roles", "Try software engineering, data science, machine learning, cybersecurity, cloud, QA, product analytics, or IT."],
        ["Business roles", "Try product management, business analyst, operations, finance, marketing, strategy, sales, or customer success."],
        ["Creative roles", "Try UX design, content strategy, brand marketing, social media, video, design research, or communications."],
        ["Better filters", "Search a broad role first, then narrow by location, remote preference, company quality, and description fit."],
      ],
    },
    resumeTips: {
      eyebrow: "Resume tips",
      title: "Make your resume easier for recruiters and tools to understand",
      body:
        "A strong resume makes every part of the application process easier. Keep it specific, measurable, and easy to parse so your best evidence is visible in the first scan.",
      cards: [
        ["Use clear sections", "Include Education, Skills, Projects, Experience, and Leadership with simple headings."],
        ["Quantify impact", "Add numbers where possible, such as users, speedups, accuracy, revenue, or team size."],
        ["Lead with projects", "For students, strong class projects, hackathons, research, and personal builds can matter as much as work history."],
        ["Match keywords", "Mirror important tools, skills, and role keywords from internships you care about without stuffing the resume."],
      ],
    },
    interviewPrep: {
      eyebrow: "Interview prep",
      title: "Turn applications into confident conversations",
      body:
        "Once you find the right internships, prepare stories that connect your resume to the role. A little structure makes technical, behavioral, and project interviews feel much less chaotic.",
      cards: [
        ["Prepare your stories", "Use the STAR format for teamwork, conflict, leadership, learning quickly, and solving ambiguous problems."],
        ["Know your projects", "Be ready to explain the goal, your exact contribution, tradeoffs, tools used, and what you would improve."],
        ["Practice role basics", "Review common concepts for your target field, such as data structures, analytics metrics, finance basics, or design critique."],
        ["Ask better questions", "Prepare questions about mentorship, intern projects, team workflow, evaluation, and return-offer expectations."],
      ],
    },
  }[page];

  const showResumeCoach = page === "resumeTips";
  const showInterviewCoach = page === "interviewPrep";

  return (
    <section className="info-page animate-rise min-h-[980px] overflow-hidden rounded-lg border border-white/10 bg-slate-950/70 p-6 shadow-2xl">
      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div>
          <div className="mb-3 inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-sm font-medium text-cyan-100">
            {content.eyebrow}
          </div>
          <h2 className="text-3xl font-semibold text-white sm:text-4xl">{content.title}</h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">{content.body}</p>
          <div className="mt-6 rounded-lg border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Current focus</p>
            <p className="mt-2 text-lg font-semibold text-white">{targetRole || "Choose a role on the dashboard"}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {hasResume
                ? "Your uploaded resume is ready, so the coaches can use it when service quota is available."
                : "Upload your resume on the dashboard first for more personalized guidance."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateToPage("dashboard")}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-teal-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-teal-200"
          >
            <Home className="h-4 w-4" />
            Open Dashboard
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {content.cards.map(([title, description], index) => (
            <article
              key={title}
              className="dashboard-card animate-rise rounded-lg border border-white/10 bg-slate-900/80 p-5"
              style={{ animationDelay: `${index * 90}ms` }}
            >
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {showResumeCoach && (
          <CoachPanel
            title="Resume Coach"
            subtitle="Ask about bullet points, project wording, skills, formatting, and role keywords."
            section="resumeTips"
            messages={coachMessages.resumeTips}
            value={coachInputs.resumeTips}
            isBusy={activeCoach === "resumeTips"}
            placeholder="How can I improve my project bullets for this role?"
            onChange={(value) => onCoachInputChange("resumeTips", value)}
            onSubmit={(event) => onCoachSubmit(event, "resumeTips")}
          />
        )}

        {showResumeCoach && (
          <section className="motion-panel rounded-lg border border-white/10 bg-slate-900/80 p-5">
            <h3 className="text-xl font-semibold text-white">Resume review checklist</h3>
            <div className="mt-4 grid gap-3">
              {[
                "Every bullet starts with a strong action verb.",
                "Projects mention tools, impact, and what you personally built.",
                "Skills are grouped by category instead of one long list.",
                "The top half of the resume shows your strongest evidence.",
                "The file is a text-based PDF, not a scanned image.",
              ].map((item) => (
                <div key={item} className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
                  {item}
                </div>
              ))}
            </div>
          </section>
        )}

        {showInterviewCoach && (
          <section className="motion-panel rounded-lg border border-white/10 bg-slate-900/80 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white">Prepared practice questions</h3>
                <p className="mt-1 text-sm text-slate-400">Generated from your resume and current target role.</p>
              </div>
              <button
                type="button"
                onClick={onGenerateInterviewQuestions}
                disabled={isGeneratingQuestions}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGeneratingQuestions ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                Prepare Questions
              </button>
            </div>
            <div className="mt-4 grid gap-3">
              {(interviewQuestions.length
                ? interviewQuestions
                : defaultInterviewQuestions(targetRole)
              ).map((item) => (
                <div key={item.question} className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3">
                  <p className="text-sm font-semibold leading-6 text-white">{item.question}</p>
                  <div className="mt-3 rounded-lg border border-indigo-300/20 bg-indigo-300/10 px-3 py-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-100">Reference answer</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.reference_answer}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {showInterviewCoach && (
          <CoachPanel
            title="Interview Coach"
            subtitle="Ask for answer practice, role-specific prep, or feedback on how to explain your resume."
            section="interviewPrep"
            messages={coachMessages.interviewPrep}
            value={coachInputs.interviewPrep}
            isBusy={activeCoach === "interviewPrep"}
            placeholder="Help me answer: tell me about yourself for this internship."
            onChange={(value) => onCoachInputChange("interviewPrep", value)}
            onSubmit={(event) => onCoachSubmit(event, "interviewPrep")}
          />
        )}
      </div>
    </section>
  );
}

function CoachPanel({
  title,
  subtitle,
  section,
  messages,
  value,
  isBusy,
  placeholder,
  onChange,
  onSubmit,
}: {
  title: string;
  subtitle: string;
  section: CoachSection;
  messages: ChatMessage[];
  value: string;
  isBusy: boolean;
  placeholder: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="motion-panel rounded-lg border border-cyan-300/20 bg-slate-900/85 p-5 shadow-glow">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-200">
          <MessageCircle className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <p className="text-sm text-slate-400">{subtitle}</p>
        </div>
      </div>

      <div className="chat-scroll flex max-h-[440px] min-h-[320px] flex-col gap-3 overflow-y-auto rounded-lg border border-white/10 bg-slate-950/60 p-3">
        {messages.map((message, index) => (
          <div
            key={`${section}-${message.role}-${index}-${message.content.slice(0, 16)}`}
            className={`chat-bubble flex gap-2 ${message.role === "student" ? "justify-end" : "justify-start"}`}
          >
            {message.role === "assistant" && <MessageCircle className="mt-2 h-4 w-4 shrink-0 text-cyan-200" />}
            <p
              className={`max-w-[86%] whitespace-pre-line rounded-lg px-3 py-2 text-sm leading-6 ${
                message.role === "student"
                  ? "bg-teal-400 text-slate-950"
                  : "border border-white/10 bg-white/[0.05] text-slate-200"
              }`}
            >
              {message.content}
            </p>
          </div>
        ))}
        {isBusy && (
          <div className="flex items-center gap-2 text-sm text-cyan-100">
            <Loader2 className="h-4 w-4 animate-spin" />
            Thinking through your question
          </div>
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-3 flex gap-2">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300"
          placeholder={placeholder}
        />
        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex items-center justify-center rounded-lg bg-cyan-300 px-4 py-3 text-slate-950 transition hover:-translate-y-0.5 hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label={`Send ${title} message`}
        >
          {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </section>
  );
}

function defaultInterviewQuestions(targetRole: string): InterviewQuestion[] {
  const role = targetRole || "target";

  return [
    {
      question: `Tell me about a project that proves you are ready for a ${role} internship.`,
      reference_answer:
        "Pick one project that is closest to the role. Explain the problem, your specific contribution, the tools you used, and one measurable or concrete result. End with what the project taught you about the kind of work this internship requires.",
    },
    {
      question: "Walk me through a challenge on your resume and how you solved it.",
      reference_answer:
        "Use the STAR format: situation, task, action, result. Keep the context short, focus most of the answer on what you personally did, and include how you handled uncertainty, debugging, teamwork, or feedback.",
    },
    {
      question: "Which skill from your resume is most relevant to this role, and why?",
      reference_answer:
        "Name one skill that appears in the internship description or is clearly useful for the role. Give a short example of where you used it, then connect it directly to how you would contribute as an intern.",
    },
    {
      question: "Describe a time you learned a tool or concept quickly.",
      reference_answer:
        "Choose a real moment from a project, class, hackathon, or job. Explain why you needed to learn it, how you approached learning, how you applied it, and what changed because you learned it.",
    },
    {
      question: "What would you improve in one of your listed projects if you had more time?",
      reference_answer:
        "Choose an improvement that shows maturity, such as testing, performance, accessibility, documentation, better data, or cleaner design. Explain why that improvement matters and what first step you would take.",
    },
  ];
}

function InfoList({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) {
    return null;
  }

  return (
    <div className="rounded-lg border border-white/10 bg-slate-900/80 p-4">
      <h3 className="font-semibold text-white">{title}</h3>
      <ul className="mt-2 space-y-2 text-sm text-slate-300">
        {items.map((item) => (
          <li key={item} className="rounded-md bg-white/[0.04] px-3 py-2">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
