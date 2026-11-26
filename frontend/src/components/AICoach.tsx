import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Copy, Eraser, RefreshCw, Square } from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import { useToast } from "../lib/toast";
import type { CoachId } from "../lib/types";
import { copyText } from "../lib/utils";
import { cn } from "../lib/cn";
import { m, AnimatePresence } from "../lib/motion";
import { RichText } from "./RichText";
import { IconButton } from "./ui/Button";

/**
 * Chat surface shared by the resume and interview coaches. The backend returns
 * a complete response rather than a stream, so the typing indicator reflects
 * real pending state rather than faking token-by-token output.
 */
export function AICoach({
  coach,
  title,
  intro,
  prompts,
  framing,
  placeholder,
  className,
}: {
  coach: CoachId;
  title: string;
  intro: string;
  prompts: string[];
  framing: (message: string) => string;
  placeholder: string;
  className?: string;
}) {
  const { chats, appendChat, resetChat, requireAccount, resume } = useStore();
  const toast = useToast();

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastUserMessage = useRef("");

  const messages = chats[coach];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, busy]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    if (!requireAccount("ask the coach")) return;

    lastUserMessage.current = message;
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    appendChat(coach, { role: "user", content: message });
    setBusy(true);

    try {
      const data = await api.chat(framing(message), resume.text);
      appendChat(coach, { role: "assistant", content: data.answer });
    } catch (error) {
      toast.error("The coach could not answer", error instanceof Error ? error.message : undefined);
      appendChat(coach, {
        role: "assistant",
        content: "I could not reach the assistant service just now. Try that question again in a moment.",
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const copyMessage = async (content: string, index: number) => {
    if (await copyText(content)) {
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1600);
    }
  };

  return (
    <div className={cn("panel flex flex-col overflow-hidden", className)}>
      {/* Header */}
      <div className="flex shrink-0 items-center gap-2.5 border-b border-line/12 px-4 py-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line/14 bg-surface-2 font-mono text-xs text-fg-2">
          ih
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className="truncate text-xs text-fg-3">
            {busy ? "Thinking…" : resume.has_resume ? "Reading your resume" : "No resume uploaded"}
          </p>
        </div>
        {messages.length > 0 && (
          <IconButton label="Clear conversation" icon={<Eraser size={16} />} onClick={() => resetChat(coach)} />
        )}
      </div>

      {/* Transcript */}
      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto p-4 scrollbar-slim">
        {messages.length === 0 && (
          <div className="animate-fade-in">
            <p className="max-w-reading text-base leading-relaxed text-fg-2 text-pretty">{intro}</p>
            <div className="mt-4 grid gap-2">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void send(prompt)}
                  className="rounded-lg border border-line/12 px-3 py-2.5 text-left text-sm text-fg-2 transition-colors duration-150 hover:border-line/25 hover:text-fg"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((message, index) => (
            <m.div
              key={`${coach}-${index}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className={cn("group", message.role === "user" && "flex justify-end")}
            >
              {message.role === "user" ? (
                <p className="max-w-[85%] rounded-xl rounded-br-sm bg-surface-2 px-3.5 py-2.5 text-base text-fg">
                  {message.content}
                </p>
              ) : (
                <div className="flex gap-2.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line/12 bg-surface-2 font-mono text-[10px] text-fg-3">
                    ih
                  </span>
                  <div className="min-w-0 flex-1">
                    <RichText content={message.content} />
                    <div className="mt-2 flex items-center gap-1 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => void copyMessage(message.content, index)}
                        className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-fg-3 transition hover:bg-surface-3 hover:text-fg"
                      >
                        {copiedIndex === index ? (
                          <>
                            <Check size={11} className="text-positive" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy size={11} /> Copy
                          </>
                        )}
                      </button>
                      {index === messages.length - 1 && !busy && (
                        <button
                          type="button"
                          onClick={() => void send(lastUserMessage.current)}
                          className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-fg-3 transition hover:bg-surface-3 hover:text-fg"
                        >
                          <RefreshCw size={11} /> Retry
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </m.div>
          ))}
        </AnimatePresence>

        {busy && (
          <div className="flex gap-2.5">
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line/12 bg-surface-2 font-mono text-[10px] text-fg-3">
              ih
            </span>
            <div className="flex items-center gap-1 pt-1.5">
              {[0, 1, 2].map((dot) => (
                <m.span
                  key={dot}
                  className="h-1.5 w-1.5 rounded-full bg-fg-3"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.1, repeat: Infinity, delay: dot * 0.16 }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
        className="shrink-0 border-t border-line/12 p-3"
      >
        <div className="flex items-end gap-2 rounded-xl border border-line/12 bg-surface-2 px-3 py-2 transition-colors duration-200 focus-within:border-accent focus-within:ring-4 focus-within:ring-brand/12">
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              event.target.style.height = "auto";
              event.target.style.height = `${Math.min(event.target.scrollHeight, 150)}px`;
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
            placeholder={placeholder}
            aria-label="Message the coach"
            className="max-h-[9.5rem] min-h-[1.75rem] flex-1 resize-none bg-transparent py-1.5 text-base leading-relaxed outline-none placeholder:text-fg-3"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-fg text-bg transition-colors duration-150 disabled:opacity-25 [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-10"
            aria-label="Send message"
          >
            {busy ? <Square size={12} className="fill-current" /> : <ArrowUp size={16} />}
          </button>
        </div>
        <p className="mt-1.5 px-1 text-xs text-fg-3">Enter sends · Shift + Enter adds a line</p>
      </form>
    </div>
  );
}
