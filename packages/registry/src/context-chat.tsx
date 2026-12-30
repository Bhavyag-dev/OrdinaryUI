"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, History, RotateCcw, Square, Trash2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

export type ChatMessage = { role: "user" | "assistant"; text: string };
export type ChatSource = {
  id: string;
  label: string;
  suggestions?: readonly string[];
  initialMessages?: readonly ChatMessage[];
};
export type ChatRequest = {
  source: string;
  messages: readonly ChatMessage[];
  signal: AbortSignal;
};
type Answer = string | AsyncIterable<string>;
export type ContextChatProps = {
  sources: readonly ChatSource[];
  onAsk: (request: ChatRequest) => Answer | Promise<Answer>;
  placeholder?: string;
  className?: string;
};

type Thread = {
  messages: readonly ChatMessage[];
  draft: string;
  phase: "ready" | "writing" | "stopped" | "error";
};

function start(source: ChatSource): Thread {
  return { messages: source.initialMessages ?? [], draft: "", phase: "ready" };
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className="size-6 shrink-0">
      <rect
        x="3"
        y="3"
        width="17"
        height="21"
        rx="3"
        transform="rotate(-11 11 14)"
        fill="#ECA924"
      />
      <g transform="rotate(6 16 15)">
        <rect x="7" y="4" width="18" height="22" rx="3" fill="#FFE495" stroke="#DDA532" />
        <path
          d="M11 10H21M11 14H21M11 18H17"
          stroke="#946013"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function ContextChat({
  sources,
  onAsk,
  placeholder = "Ask a follow-up…",
  className = "",
}: ContextChatProps) {
  const [selected, setSelected] = useState(sources[0]?.id);
  const [threads, setThreads] = useState(() => new Map<string, Thread>());
  const source = sources.find((s) => s.id === selected) ?? sources[0];
  const thread = source ? (threads.get(source.id) ?? start(source)) : null;
  const task = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const [readingPast, setReadingPast] = useState(false);
  const reduced = useReducedMotion();
  const writing = thread?.phase === "writing";
  const last = thread?.messages.at(-1);

  const sourceId = source?.id;
  useLayoutEffect(() => {
    follow.current = true;
    // A parent can replace the available notes while a request is in flight.
    return () => {
      if (!task.current || sourceId === undefined) return;
      task.current.abort();
      task.current = null;
      setThreads((previous) => {
        const pending = previous.get(sourceId);
        return pending?.phase === "writing"
          ? new Map(previous).set(sourceId, { ...pending, phase: "stopped" })
          : previous;
      });
    };
  }, [sourceId]);
  useLayoutEffect(() => {
    if (follow.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [thread?.messages, source?.id]);

  if (!source || !thread) return null;

  function update(change: (state: Thread) => Thread) {
    setThreads((previous) =>
      new Map(previous).set(source.id, change(previous.get(source.id) ?? start(source))),
    );
  }
  function stop() {
    if (!task.current) return;
    task.current.abort();
    task.current = null;
    update((t) => ({ ...t, phase: "stopped" }));
  }
  function clear() {
    stop();
    follow.current = true;
    setReadingPast(false);
    update(() => ({ messages: [], draft: "", phase: "ready" }));
  }

  async function ask(text: string, keepDraft = false) {
    const question = text.trim();
    if (!question || task.current || !thread) return;
    const controller = new AbortController();
    task.current = controller;
    const { signal } = controller;
    // An interrupted turn is visible in the UI but not sent as a completed answer.
    const history = thread.phase === "ready" ? thread.messages : thread.messages.slice(0, -2);
    const messages: ChatMessage[] = [...history, { role: "user", text: question }];
    const append = (answer: string, phase: Thread["phase"]) => {
      if (signal.aborted) return;
      update((t) => ({
        ...t,
        messages: [...messages, { role: "assistant", text: answer }],
        phase,
      }));
    };
    follow.current = true;
    setReadingPast(false);
    if (!keepDraft) update((t) => ({ ...t, draft: "" }));
    let answer = "";
    append(answer, "writing");
    try {
      const result = await onAsk({ source: source.id, messages, signal });
      if (signal.aborted) return;
      if (typeof result === "string") {
        answer = result;
      } else {
        for await (const chunk of result) {
          if (signal.aborted) return;
          answer += chunk;
          if (!reduced) append(answer, "writing");
        }
      }
      append(answer, answer.trim() ? "ready" : "error");
    } catch {
      append(answer, "error");
    } finally {
      if (task.current === controller) task.current = null;
    }
  }

  const bubbles = thread.messages.map((m, i) => {
    const mine = m.role === "user";
    const pending = writing && i === thread.messages.length - 1;
    if (!m.text && !pending) return null;
    return (
      <motion.div
        key={source.id + "-" + i}
        initial={
          !writing || reduced || i < thread.messages.length - 2 ? false : { opacity: 0, y: 5 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className={
          mine
            ? "ml-auto w-fit max-w-[88%] rounded-[17px] rounded-br-md bg-[#2152d6] px-3 py-1.5 text-white"
            : "flex items-start gap-2 pr-1"
        }
      >
        <span className="sr-only">{mine ? "You" : "Assistant"} </span>
        {!mine && (
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="mt-0.5 size-4 shrink-0 text-[#2152d6] dark:text-blue-300"
            initial={{ rotate: 0 }}
            animate={{ rotate: pending && !reduced ? 360 : 0 }}
            transition={{
              duration: pending && !reduced ? 2 : 0,
              repeat: pending && !reduced ? Infinity : 0,
              ease: "linear",
            }}
          >
            {Array.from({ length: 10 }, (_, n) => (
              <rect
                key={n}
                x="8.8"
                y="0.5"
                width="2.4"
                height="6"
                rx="1.2"
                fill="currentColor"
                transform={`rotate(${36 * n} 10 10)`}
              />
            ))}
          </motion.svg>
        )}
        <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
          {m.text || "Reading…"}
          {pending && m.text && (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-3 w-0.5 bg-current align-middle"
            />
          )}
        </span>
      </motion.div>
    );
  });
  const interrupted = thread.phase === "stopped" || thread.phase === "error";
  const status = writing
    ? "Writing a reply…"
    : thread.phase === "stopped"
      ? "Reply stopped"
      : thread.phase === "error"
        ? "No reply"
        : last?.role === "assistant"
          ? last.text
          : "";

  return (
    <section
      aria-label="Context chat"
      className={`w-full max-w-[360px] rounded-[22px] border border-neutral-200 bg-white p-3 text-[13px] leading-[1.45] text-[#22242b] shadow-[0_2px_4px_#00000005,0_7px_20px_-14px_#14132b2b] dark:border-neutral-700 dark:bg-[#202125] dark:text-white ${className}`}
    >
      <div className="mb-2 flex items-center gap-1">
        <label className="relative flex h-8 min-w-0 items-center gap-2 rounded-lg px-1 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-blue-500">
          <motion.span
            className="shrink-0"
            key={source.id}
            initial={reduced || source === sources[0] ? false : { rotate: -12, y: 2 }}
            animate={{ rotate: 0, y: 0 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
          >
            <NoteIcon />
          </motion.span>
          <span className="truncate text-sm tracking-[-0.025em]">{source.label}</span>
          <ChevronDown size={14} />
          <select
            aria-label="Chat source"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            value={source.id}
            onChange={(e) => {
              setReadingPast(false);
              setSelected(e.target.value);
            }}
          >
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex shrink-0">
          {thread.messages.length > 2 && (
            <button
              type="button"
              aria-label={readingPast ? "Show latest message" : "Show previous messages"}
              title={readingPast ? "Show latest message" : "Show previous messages"}
              className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-700 dark:hover:text-white"
              onClick={() => {
                const area = log.current;
                if (!area) return;
                area.scrollTop = readingPast ? area.scrollHeight : 0;
                area.focus({ preventScroll: true });
              }}
            >
              {readingPast ? <ArrowDown size={16} /> : <History size={16} />}
            </button>
          )}
          <button
            type="button"
            aria-label="Clear conversation"
            title="Clear conversation"
            disabled={!thread.messages.length && !thread.draft}
            onClick={clear}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-700 dark:hover:text-white"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      <div
        ref={log}
        role="log"
        aria-label={source.label + " conversation"}
        aria-live="off"
        aria-busy={writing}
        tabIndex={0}
        onScroll={(e) => {
          const area = e.currentTarget;
          follow.current = area.scrollHeight - area.scrollTop - area.clientHeight < 24;
          setReadingPast(!follow.current);
        }}
        className="h-[108px] space-y-2.5 overflow-y-auto overscroll-contain rounded-lg px-1 py-1 [scrollbar-width:thin]"
      >
        {!thread.messages.length && (
          <p className="pt-7 text-center text-neutral-600 dark:text-neutral-300">
            Ask about {source.label}.
          </p>
        )}
        {bubbles.slice(0, -2)}
        {bubbles.length > 0 && <div className="min-h-full space-y-2.5">{bubbles.slice(-2)}</div>}
      </div>
      <span className="sr-only" role="status">
        {status}
      </span>
      <div className="my-2 flex min-h-8 empty:hidden items-center gap-1.5 overflow-x-auto overscroll-contain px-0.5 [scrollbar-width:thin]">
        {interrupted ? (
          <>
            <span className="text-xs text-neutral-600 dark:text-neutral-300">{status}</span>
            <button
              type="button"
              className="ml-auto flex min-h-8 items-center gap-1.5 rounded-lg px-2 font-medium hover:bg-neutral-100 dark:hover:bg-neutral-700"
              onClick={() => void ask(thread.messages.at(-2)?.text ?? "", true)}
            >
              <RotateCcw size={13} />
              Retry
            </button>
          </>
        ) : (
          source.suggestions?.map((q) => (
            <button
              key={q}
              type="button"
              disabled={writing}
              onClick={() => void ask(q, true)}
              className="h-8 shrink-0 rounded-full border border-neutral-200 px-2.5 text-xs font-medium transition-[background-color,scale,opacity] duration-150 ease-out enabled:hover:bg-neutral-100 enabled:active:scale-[.96] disabled:opacity-50 dark:border-neutral-600 dark:enabled:hover:bg-neutral-700"
            >
              {q}
            </button>
          ))
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(thread.draft);
        }}
        className="flex items-end gap-1.5 rounded-[16px] border border-neutral-300 bg-[#f6f7f9] p-1.5 pl-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 dark:border-neutral-600 dark:bg-[#151619]"
      >
        <textarea
          aria-label="Chat message"
          placeholder={placeholder}
          rows={1}
          value={thread.draft}
          onChange={(e) => {
            const draft = e.target.value;
            update((t) => ({ ...t, draft }));
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!writing) e.currentTarget.form?.requestSubmit();
            }
            if (e.key === "Escape" && writing) {
              e.preventDefault();
              stop();
            }
          }}
          className="max-h-24 min-h-8 min-w-0 flex-1 resize-none overscroll-contain py-1.5 text-base sm:text-sm leading-5 outline-none! [field-sizing:content] placeholder:text-neutral-600 dark:placeholder:text-neutral-400"
        />
        <button
          type={writing ? "button" : "submit"}
          disabled={!writing && !thread.draft.trim()}
          aria-label={writing ? "Stop response" : "Send message"}
          onClick={
            writing
              ? (e) => {
                  e.preventDefault();
                  stop();
                }
              : undefined
          }
          className="grid size-8 shrink-0 place-items-center rounded-[11px] bg-[#17191e] text-white transition-[scale,background-color] duration-150 ease-out enabled:hover:bg-[#2152d6] enabled:active:scale-[.96] disabled:bg-[#dfe2e8] disabled:text-[#626671] dark:bg-white dark:text-black dark:enabled:hover:bg-blue-200 dark:disabled:bg-neutral-700 dark:disabled:text-neutral-300"
        >
          {writing ? <Square size={13} fill="currentColor" /> : <ArrowUp size={18} />}
        </button>
      </form>
    </section>
  );
}
