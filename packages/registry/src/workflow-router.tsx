"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Flag, Mail, Play, Reply, Square } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

export type Branch = { id: string; label: string; icon?: ReactNode };
export type WorkflowRouterProps = {
  title?: string;
  source?: ReactNode;
  inputs: readonly { id: string; label: string }[];
  branches: readonly [Branch, Branch];
  onRoute: (input: string, signal: AbortSignal) => string | Promise<string>;
  initialResult?: { input: string; branch: string };
  className?: string;
};

type Run = { input: string; phase: "routing" | "error" | "done" | "stored"; branch?: string };

const paths = ["M116 64 C178 64 159 30 218 30", "M116 64 C178 64 159 98 218 98"];
const colors = ["#028164", "#db4a64"];

export function WorkflowRouter({
  title = "Workflow",
  source = <Mail size={21} />,
  inputs,
  branches,
  onRoute,
  initialResult,
  className = "",
}: WorkflowRouterProps) {
  const [run, setRun] = useState<Run | null>(() =>
    initialResult ? { ...initialResult, phase: "stored" } : null,
  );
  const active = useRef<AbortController | null>(null);
  const reduced = useReducedMotion();
  const busy = run?.phase === "routing";
  const reveal = run?.phase === "done" && !reduced;
  const branch = branches.find((b) => b.id === run?.branch);

  useEffect(() => () => active.current?.abort(), []);

  async function route(input: string) {
    active.current?.abort();
    if (busy && run.input === input) {
      active.current = null;
      setRun(null);
      return;
    }
    const task = new AbortController();
    active.current = task;
    setRun({ input, phase: "routing" });
    try {
      const id = await onRoute(input, task.signal);
      if (task.signal.aborted) return;
      if (!branches.some((b) => b.id === id)) throw Error("Unknown branch");
      setRun({ input, phase: "done", branch: id });
    } catch {
      if (!task.signal.aborted) setRun({ input, phase: "error" });
    } finally {
      if (active.current === task) active.current = null;
    }
  }

  return (
    <section
      aria-label={title}
      className={`@container/router w-full max-w-[356px] overflow-hidden rounded-[22px] border border-neutral-200 bg-white text-neutral-950 shadow-[0_2px_4px_#00000006,0_8px_20px_-12px_#14132b24] dark:border-neutral-700 dark:bg-[#202023] dark:text-neutral-50 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1">
        <strong className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.035em]">
          {title}
        </strong>
        <span
          role="status"
          className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300"
        >
          {run && (
            <span className="sr-only">
              {inputs.find((item) => item.id === run.input)?.label} ·{" "}
            </span>
          )}
          {busy ? (
            "Routing…"
          ) : run?.phase === "error" ? (
            "Failed · retry"
          ) : branch ? (
            <>
              <Check size={14} className="text-emerald-700 dark:text-emerald-400" />
              Routed<span className="sr-only"> to {branch.label}</span>
            </>
          ) : (
            "Ready"
          )}
        </span>
      </div>
      <span className="sr-only">
        Available routes are {branches[0].label} and {branches[1].label}.
      </span>
      <div aria-hidden="true" className="relative mx-3 my-1 h-32">
        <div className="absolute inset-0 mask-[linear-gradient(transparent,black_20%,black_80%,transparent)] bg-[radial-gradient(circle,#9294a04a_0.7px,transparent_1px)] bg-size-[12px_12px]" />
        <svg
          viewBox="0 0 300 128"
          preserveAspectRatio="none"
          fill="none"
          strokeLinecap="round"
          className="absolute inset-0 size-full text-[#c8c9d2] dark:text-[#505058]"
        >
          <path d="M30 64 H116" stroke="currentColor" strokeWidth="1.6" />
          <motion.path
            d="M30 64 H116"
            stroke="#7162f2"
            strokeWidth="2.5"
            initial={false}
            animate={{ pathLength: run ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.35 }}
          />
          {busy && !reduced && (
            <motion.path
              d="M30 64 H116"
              stroke="#e9e7ff"
              strokeWidth="3"
              initial={{ pathLength: 0.14, pathOffset: 0 }}
              animate={{ pathLength: 0.14, pathOffset: 1.14 }}
              transition={{ duration: 0.85, ease: "linear", repeat: Infinity }}
            />
          )}
          {paths.map((d, i) => (
            <g key={d}>
              <path d={d} stroke="currentColor" strokeWidth="1.6" />
              {branch === branches[i] && (
                <motion.path
                  d={d}
                  stroke={colors[i]}
                  strokeWidth="2.5"
                  initial={reveal ? { pathLength: 0 } : false}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: reduced ? 0 : 0.55, ease: "easeInOut" }}
                />
              )}
            </g>
          ))}
        </svg>
        <div className="absolute top-1/2 left-[10%] grid size-10 @max-[285px]/router:size-9 -translate-1/2 place-items-center rounded-[13px] border border-neutral-200 bg-white text-neutral-800 shadow-sm dark:border-neutral-600 dark:bg-neutral-800 dark:text-white">
          {source}
        </div>
        <div className="absolute top-1/2 left-[38.67%] -translate-1/2">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-[18px] bg-indigo-500/25"
            initial={false}
            animate={
              busy && !reduced ? { scale: [1, 1.45], opacity: [1, 0] } : { opacity: 0, scale: 1 }
            }
            transition={
              busy && !reduced
                ? { repeat: Infinity, duration: 1.2, ease: "easeOut" }
                : { duration: 0.15 }
            }
          />
          <div className="relative grid size-14 @max-[285px]/router:size-12 place-items-center rounded-[18px] bg-linear-to-b from-[#615dfa] to-[#302abc] text-white shadow-[inset_0_2px_2px_#ffffff50,inset_0_-2px_4px_#20147666,0_5px_10px_-4px_#5019dc66]">
            <motion.svg
              viewBox="0 0 40 40"
              className="size-10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              initial={false}
              animate={{ rotate: busy && !reduced ? 360 : 0 }}
              transition={
                busy && !reduced
                  ? { duration: 2.8, ease: "linear", repeat: Infinity }
                  : { duration: 0 }
              }
            >
              {Array.from({ length: 8 }, (_, i) => (
                <path
                  key={i}
                  d="M20 3.5C30 6 33 16 23.4 21A9.6 9.6 0 0 1 20 3.5Z"
                  transform={`rotate(${i * 45} 20 20)`}
                />
              ))}
            </motion.svg>
          </div>
        </div>
        {branches.map((b, i) => {
          const selected = branch === b;
          return (
            <motion.div
              key={b.id}
              initial={false}
              animate={{ scale: selected && !reduced ? [1, 0.96, 1] : 1 }}
              transition={{ delay: selected && !reduced ? 0.42 : 0, duration: 0.3 }}
              className={`absolute right-0 flex h-10 w-[31%] min-w-[74px] -translate-y-1/2 @max-[285px]/router:gap-1 @max-[285px]/router:px-1 items-center justify-center gap-1.5 rounded-xl border bg-white px-1.5 text-[12px] font-medium shadow-xs dark:bg-[#29292c] ${i ? "top-[76.5625%]" : "top-[23.4375%]"} ${selected ? (i ? "border-rose-400 text-rose-800 dark:text-rose-200" : "border-emerald-500 text-emerald-800 dark:text-emerald-200") : "border-neutral-200 text-neutral-600 dark:border-neutral-600 dark:text-neutral-300"}`}
            >
              {b.icon ?? (i ? <Flag size={15} /> : <Reply size={16} />)}
              <span className="truncate">{b.label}</span>
              {selected && (
                <motion.span
                  initial={reveal ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={{ delay: reveal ? 0.4 : 0 }}
                  className={`absolute -top-1.5 -right-1 grid size-4 place-items-center rounded-full text-white ${i ? "bg-rose-600" : "bg-emerald-700"}`}
                >
                  <Check size={11} />
                </motion.span>
              )}
            </motion.div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 p-3 pt-1">
        {inputs.map(({ id, label }) => {
          const chosen = run?.input === id;
          const stop = chosen && busy;
          return (
            <button
              type="button"
              key={id}
              onClick={() => void route(id)}
              aria-label={`${stop ? "Stop" : "Run"} ${label}`}
              className={`flex min-h-10 min-w-0 flex-1 basis-24 @max-[302px]/router:text-[12px] @max-[302px]/router:gap-1 @max-[302px]/router:px-1 items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] font-medium transition-[background-color,color,scale] duration-150 ease-out active:scale-[.96] motion-reduce:transition-none ${chosen ? "bg-[#24232b] text-white hover:bg-[#36353e] dark:bg-neutral-100 dark:text-black dark:hover:bg-white" : "bg-[#f1f1f4] hover:bg-[#e5e5eb] dark:bg-neutral-700 dark:hover:bg-neutral-600"}`}
            >
              {stop ? (
                <Square className="fill-current" size={11} />
              ) : (
                <Play className="fill-current" size={12} />
              )}
              <span className="leading-tight [overflow-wrap:anywhere]">{label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
