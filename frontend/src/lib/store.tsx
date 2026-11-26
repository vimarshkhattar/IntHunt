import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../supabaseClient";
import { api } from "./api";
import { useLocalState } from "./useLocalState";
import { extractSkills } from "./skills";
import { makeApplication, type Application, type Stage } from "./applications";
import {
  jobKey,
  type ChatMessage,
  type CoachId,
  type InterviewQuestion,
  type Job,
  type MatchAnalysis,
  type ResumeStatus,
} from "./types";

export type SearchParams = {
  query: string;
  location: string;
  country: string;
  maxResults: number;
};

/** A completed deep (Groq) analysis, kept so the dashboard can chart real data. */
export type MatchRecord = {
  key: string;
  title: string;
  company: string;
  score: number;
  matched: string[];
  missing: string[];
  at: string;
};

type Store = {
  /* auth */
  session: Session | null;
  authReady: boolean;
  isSignedIn: boolean;
  authOpen: boolean;
  openAuth: () => void;
  setAuthOpen: (open: boolean) => void;
  signOut: () => Promise<void>;
  requireAccount: (action: string) => boolean;
  gateMessage: string;

  /* resume */
  resume: ResumeStatus;
  setResume: (status: ResumeStatus) => void;
  refreshResume: () => Promise<void>;
  resumeSkills: string[];
  setResumeSkills: (skills: string[]) => void;

  /* search */
  params: SearchParams;
  setParams: (next: Partial<SearchParams>) => void;
  jobs: Job[];
  setJobs: (jobs: Job[]) => void;
  searched: boolean;
  setSearched: (value: boolean) => void;
  searchHistory: Array<{ query: string; count: number; at: string }>;
  recordSearch: (query: string, count: number) => void;

  /* application tracker */
  applications: Application[];
  isTracked: (job: Job) => boolean;
  toggleTracked: (job: Job) => boolean;
  moveApplication: (id: string, stage: Stage) => void;
  updateApplication: (id: string, patch: Partial<Application>) => void;
  removeApplication: (id: string) => void;

  /* analysis history */
  matches: MatchRecord[];
  recordMatch: (job: Job, analysis: MatchAnalysis) => void;

  /* coaches */
  chats: Record<CoachId, ChatMessage[]>;
  appendChat: (coach: CoachId, message: ChatMessage) => void;
  resetChat: (coach: CoachId) => void;

  /* interview */
  questions: InterviewQuestion[];
  setQuestions: (questions: InterviewQuestion[]) => void;
  answers: Record<string, string>;
  saveAnswer: (question: string, answer: string) => void;
};

const emptyResume: ResumeStatus = { has_resume: false, filename: "", characters: 0 };

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authOpen, setAuthOpen] = useState(false);
  const [gateMessage, setGateMessage] = useState("");

  const [resume, setResume] = useState<ResumeStatus>(emptyResume);
  const [resumeSkills, setResumeSkills] = useLocalState<string[]>("ih.resumeSkills", []);

  const [params, setParamsState] = useLocalState<SearchParams>("ih.search", {
    query: "software engineering",
    location: "New York",
    country: "us",
    maxResults: 50,
  });
  const [jobs, setJobs] = useState<Job[]>([]);
  const [searched, setSearched] = useState(false);
  const [searchHistory, setSearchHistory] = useLocalState<Store["searchHistory"]>("ih.history", []);

  const [applications, setApplications] = useLocalState<Application[]>("ih.applications", []);
  const [matches, setMatches] = useLocalState<MatchRecord[]>("ih.matches", []);
  const [chats, setChats] = useLocalState<Record<CoachId, ChatMessage[]>>("ih.chats", {
    resume: [],
    interview: [],
  });
  const [questions, setQuestions] = useLocalState<InterviewQuestion[]>("ih.questions", []);
  const [answers, setAnswers] = useLocalState<Record<string, string>>("ih.answers", {});

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) setAuthOpen(false);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const refreshResume = useCallback(async () => {
    try {
      // Ask for the text too so skill detection survives a page refresh.
      const status = await api.resumeStatus(true);
      setResume({
        has_resume: status.has_resume,
        filename: status.filename,
        characters: status.characters,
      });
      setResumeSkills(status.text ? extractSkills(status.text) : []);
    } catch {
      setResume(emptyResume);
    }
  }, [setResumeSkills]);

  useEffect(() => {
    void refreshResume();
  }, [refreshResume]);

  const isSignedIn = Boolean(session) || !isSupabaseConfigured;

  const store = useMemo<Store>(() => {
    const findApplication = (job: Job) => applications.find((item) => item.id === jobKey(job));

    return {
      session,
      authReady,
      isSignedIn,
      authOpen,
      openAuth: () => setAuthOpen(true),
      setAuthOpen: (open: boolean) => {
        setAuthOpen(open);
        if (!open) setGateMessage("");
      },
      signOut: async () => {
        await supabase?.auth.signOut();
        setSession(null);
      },
      requireAccount: (action) => {
        if (isSignedIn) return true;
        setGateMessage(`Create an account or log in to ${action}.`);
        setAuthOpen(true);
        return false;
      },
      gateMessage,

      resume,
      setResume,
      refreshResume,
      resumeSkills,
      setResumeSkills,

      params,
      setParams: (next) => setParamsState((current) => ({ ...current, ...next })),
      jobs,
      setJobs,
      searched,
      setSearched,
      searchHistory,
      recordSearch: (query, count) =>
        setSearchHistory((current) =>
          [{ query, count, at: new Date().toISOString() }, ...current.filter((item) => item.query !== query)].slice(0, 12),
        ),

      applications,
      isTracked: (job) => Boolean(findApplication(job)),
      toggleTracked: (job) => {
        const id = jobKey(job);
        const exists = applications.some((item) => item.id === id);
        setApplications((current) =>
          exists ? current.filter((item) => item.id !== id) : [makeApplication(job, id), ...current],
        );
        return !exists;
      },
      moveApplication: (id, stage) =>
        setApplications((current) =>
          current.map((item) =>
            item.id === id ? { ...item, stage, updatedAt: new Date().toISOString() } : item,
          ),
        ),
      updateApplication: (id, patch) =>
        setApplications((current) =>
          current.map((item) =>
            item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
          ),
        ),
      removeApplication: (id) => setApplications((current) => current.filter((item) => item.id !== id)),

      matches,
      recordMatch: (job, analysis) => {
        const score = Number(analysis.match_score);
        if (!Number.isFinite(score)) return;
        const record: MatchRecord = {
          key: jobKey(job),
          title: job.title,
          company: job.company,
          score: Math.round(score),
          matched: analysis.matched_skills ?? [],
          missing: analysis.missing_skills ?? [],
          at: new Date().toISOString(),
        };
        setMatches((current) => [record, ...current.filter((item) => item.key !== record.key)].slice(0, 60));
        // Keep the tracker panel in sync when this role is already saved.
        setApplications((current) =>
          current.map((item) => (item.id === record.key ? { ...item, deepScore: record.score } : item)),
        );
      },

      chats,
      appendChat: (coach, message) =>
        setChats((current) => ({ ...current, [coach]: [...current[coach], message] })),
      resetChat: (coach) => setChats((current) => ({ ...current, [coach]: [] })),

      questions,
      setQuestions,
      answers,
      saveAnswer: (question, answer) => setAnswers((current) => ({ ...current, [question]: answer })),
    };
  }, [
    answers,
    applications,
    authOpen,
    authReady,
    chats,
    gateMessage,
    isSignedIn,
    jobs,
    matches,
    params,
    questions,
    refreshResume,
    resume,
    resumeSkills,
    searchHistory,
    searched,
    session,
    setAnswers,
    setApplications,
    setChats,
    setMatches,
    setParamsState,
    setQuestions,
    setResumeSkills,
    setSearchHistory,
  ]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
