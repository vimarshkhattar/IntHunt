import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { AnimatePresence, m } from "./motion";
import { cn } from "./cn";

type Tone = "success" | "error" | "info" | "loading";

type Toast = { id: number; tone: Tone; title: string; body?: string };

type ToastApi = {
  success: (title: string, body?: string) => void;
  error: (title: string, body?: string) => void;
  info: (title: string, body?: string) => void;
  /** Returns a handle that resolves the pending toast into a final state. */
  loading: (title: string, body?: string) => { done: (title: string, body?: string) => void; fail: (title: string, body?: string) => void };
};

const ToastContext = createContext<ToastApi | null>(null);

const ICONS = { success: CheckCircle2, error: AlertTriangle, info: Info, loading: Loader2 };
const TONES: Record<Tone, string> = {
  success: "text-positive",
  error: "text-negative",
  info: "text-accent",
  loading: "text-accent animate-spin",
};

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (tone: Tone, title: string, body?: string) => {
      const id = nextId++;
      setToasts((current) => [...current.slice(-3), { id, tone, title, body }]);
      if (tone !== "loading") {
        window.setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4200);
      }
      return id;
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (title, body) => void push("success", title, body),
      error: (title, body) => void push("error", title, body),
      info: (title, body) => void push("info", title, body),
      loading: (title, body) => {
        const id = push("loading", title, body);
        const settle = (tone: Tone) => (nextTitle: string, nextBody?: string) => {
          setToasts((current) =>
            current.map((toast) =>
              toast.id === id ? { ...toast, tone, title: nextTitle, body: nextBody } : toast,
            ),
          );
          window.setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4200);
        };
        return { done: settle("success"), fail: settle("error") };
      },
    }),
    [dismiss, push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = ICONS[toast.tone];
            return (
              <m.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="panel pointer-events-auto flex w-full max-w-sm items-start gap-3 p-3.5"
              >
                <Icon size={16} className={cn("mt-0.5 shrink-0", TONES[toast.tone])} />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-medium leading-5">{toast.title}</p>
                  {toast.body && <p className="mt-1 text-xs leading-5 text-fg-2">{toast.body}</p>}
                </div>
                {toast.tone !== "loading" && (
                  <button
                    type="button"
                    onClick={() => dismiss(toast.id)}
                    className="-m-1 rounded p-1 text-fg-3 transition hover:text-fg"
                    aria-label="Dismiss"
                  >
                    <X size={16} />
                  </button>
                )}
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
