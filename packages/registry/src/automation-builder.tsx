"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Play, RotateCcw, Square } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

type Choice = { id: string; label: string; icon?: ReactNode };
type Output = string | Promise<string>;
export type AutomationTrigger = Choice & {
  preview?: string;
  run: (signal: AbortSignal) => Output;
};
export type AutomationStep = Choice & {
  run: (input: string, signal: AbortSignal) => Output;
};
export type AutomationRecipe = { trigger: string; action: string; destination: string };
export type AutomationBuilderProps = {
  triggers: readonly AutomationTrigger[];
  actions: readonly AutomationStep[];
  destinations: readonly AutomationStep[];
  defaultValue?: Partial<AutomationRecipe>;
  onChange?: (recipe: AutomationRecipe) => void;
  className?: string;
};

const keys = ["trigger", "action", "destination"] as const;
const labels = ["Trigger", "AI action", "Save to"] as const;

type Progress = {
  key: string;
  state: "running" | "stopped" | "error" | "done";
  index: number;
  output: string;
};

function Artwork({ index, working }: { index: number; working: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 72 72" fill="none" className="size-full overflow-visible">
      {index === 0 ? (
        <g transform="rotate(-8 36 36)">
          <path
            d="M7 29Q7 26 10 24L32 9Q36 6 40 9L62 24Q65 26 65 29V56Q65 62 59 62H13Q7 62 7 56Z"
            fill="#2666cb"
            stroke="#1850ae"
            strokeWidth="1.5"
          />
          <path d="M8 29L35 49L64 29" stroke="#91ccff" strokeWidth="2" />
          <motion.g
            initial={false}
            animate={{ y: working ? [0, -7, 0] : 0 }}
            transition={
              working ? { repeat: Infinity, duration: 1.2, ease: "easeInOut" } : { duration: 0.18 }
            }
          >
            <rect
              x="15"
              y="14"
              width="42"
              height="37"
              rx="3.5"
              fill="#fffdf4"
              stroke="#b2c5e1"
              strokeWidth="1.3"
            />
            <path
              d="M22 23H41M22 29H50M22 35H44"
              stroke="#849abd"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </motion.g>
          <path
            d="M7 28L34 45Q36 46 38 45L65 28V56Q65 62 59 62H13Q7 62 7 56Z"
            fill="#76bcff"
            stroke="#3071df"
            strokeWidth="1.4"
          />
          <path d="M9 59L32 42Q36 39 40 42L63 59Q62 61 58 61H14Q10 61 9 59Z" fill="#539af6" />
          <path d="M9 58L33 41Q36 39 39 41L63 58" stroke="#c8e8ff" strokeWidth="1.6" />
        </g>
      ) : index === 1 ? (
        <g>
          <motion.g
            initial={false}
            animate={{ rotate: working ? 360 : 0 }}
            transition={
              working ? { duration: 3.2, ease: "linear", repeat: Infinity } : { duration: 0 }
            }
            style={{ transformOrigin: "36px 36px" }}
          >
            {["#c64037", "#f55c51", "#fa8663", "#be343c", "#f2645c", "#ed463a"].map((color, i) => (
              <g key={color} transform={`rotate(${i * 60} 36 36)`}>
                <path d="M33 33L23 11Q22 8 26 7L43 5Q46 5 46 9L40 33Z" fill={color} />
                <path d="M26 8L43 6L36 31Z" fill="#ffb887" opacity=".55" />
              </g>
            ))}
            <circle cx="36" cy="36" r="11" fill="#8f292c" />
            <circle cx="36" cy="35" r="10" fill="#fff4df" />
            <path
              d="M36 27C37 33 38 34 44 35C38 36 37 37 36 43C35 37 34 36 28 35C34 34 35 33 36 27Z"
              fill="#b82f34"
            />
          </motion.g>
        </g>
      ) : (
        <g transform="rotate(8 36 36)">
          <rect
            x="13"
            y="7"
            width="47"
            height="59"
            rx="6"
            fill="#1c5d4e"
            stroke="#0c473b"
            strokeWidth="1.5"
          />
          <rect x="15" y="12" width="44" height="51" rx="4" fill="#fff6dc" />
          <path d="M20 61H55" stroke="#dbc9a7" />
          <rect
            x="13"
            y="6"
            width="47"
            height="53"
            rx="5"
            fill="#258768"
            stroke="#16624c"
            strokeWidth="1.5"
          />
          <path d="M19 7V58" stroke="#86dbab" strokeWidth="1.5" />
          <path d="M21 7V58" stroke="#177058" />
          <rect x="27" y="16" width="23" height="15" rx="2.5" fill="#fffae4" />
          <path d="M31 21H46M31 25H41" stroke="#8b9983" strokeWidth="1.6" strokeLinecap="round" />
          <motion.path
            initial={false}
            d="M43 58V69L47 66L51 69V58Z"
            fill="#f2ae38"
            stroke="#ba671f"
            animate={{ y: working ? [0, 3, 0] : 0 }}
            transition={working ? { duration: 0.72, repeat: Infinity } : { duration: 0.15 }}
          />
        </g>
      )}
    </svg>
  );
}

export function AutomationBuilder({
  triggers,
  actions,
  destinations,
  defaultValue = {},
  onChange,
  className = "",
}: AutomationBuilderProps) {
  const [selection, setSelection] = useState(defaultValue);
  const [run, setRun] = useState<Progress | null>(null);
  const current = useRef<AbortController | null>(null);
  const reduced = useReducedMotion();
  const trigger = triggers.find((item) => item.id === selection.trigger) ?? triggers[0];
  const action = actions.find((item) => item.id === selection.action) ?? actions[0];
  const destination =
    destinations.find((item) => item.id === selection.destination) ?? destinations[0];
  const recipe = { trigger: trigger?.id, action: action?.id, destination: destination?.id };
  const key = JSON.stringify(recipe);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [key],
  );
  // An external change to the available options invalidates any saved step output.
  if (run && run.key !== key) setRun(null);
  if (!trigger || !action || !destination) return null;

  const options = [triggers, actions, destinations];
  const chosen = [trigger, action, destination];
  const busy = run?.state === "running";
  const failed = run?.state === "error";
  const complete = run?.state === "done";
  const index = run?.index ?? 0;

  function change(field: keyof AutomationRecipe, id: string) {
    const next = { ...recipe, [field]: id };
    setRun(null);
    setSelection(next);
    onChange?.(next);
  }

  async function start() {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    const steps = [action, destination];
    let output = failed ? run.output : (trigger.preview ?? "");
    let i = failed ? index : 0;
    try {
      for (; i < chosen.length; i++) {
        setRun({ key, state: "running", index: i, output });
        output = await (i === 0 ? trigger.run(signal) : steps[i - 1].run(output, signal));
        if (signal.aborted) return;
      }
      setRun({ key, state: "done", index: i, output });
    } catch {
      if (!signal.aborted) setRun({ key, state: "error", index: i, output });
    } finally {
      if (current.current === controller) current.current = null;
    }
  }

  function stop() {
    current.current?.abort();
    current.current = null;
    if (run) setRun({ ...run, state: "stopped" });
  }

  const status = busy
    ? ["Reading input…", "Processing…", "Saving…"][index]
    : failed
      ? ["Trigger failed", "Action failed", "Save failed"][index]
      : complete
        ? "Test passed"
        : run
          ? "Stopped"
          : "Sample input";
  const text = run?.output ?? trigger.preview;
  return (
    <section
      aria-label="Automation builder"
      className={`@container/flow w-full max-w-[356px] overflow-hidden rounded-[22px] border border-neutral-200 bg-white text-neutral-950 shadow-[0_2px_4px_#00000006,0_8px_20px_-12px_#14132b24] dark:border-neutral-700 dark:bg-[#202125] dark:text-neutral-50 ${className}`}
    >
      <div className="grid grid-cols-3 gap-1 border-b border-black/5 bg-[#f8f7f2] bg-[radial-gradient(#84806c38_.8px,transparent_1px)] bg-size-[14px_14px] px-2 py-3 dark:border-white/10 dark:bg-[#292a29] dark:bg-[radial-gradient(#ffffff18_.8px,transparent_1px)]">
        {chosen.map((item, i) => {
          const active = busy && index === i;
          const done = index > i;
          return (
            <label
              key={keys[i]}
              className="relative grid min-w-0 justify-items-center gap-1 rounded-xl has-focus-visible:outline-2 has-focus-visible:outline-blue-500"
            >
              <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
                {labels[i]}
              </span>
              <span className="relative flex h-16 w-full items-center justify-center">
                {i < 2 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[78%] flex w-[48%] items-center"
                  >
                    <span
                      className={`relative h-px w-full border-t border-dashed ${done ? "border-emerald-700 dark:border-emerald-300" : "border-neutral-400"}`}
                    >
                      {active && !reduced && (
                        <motion.span
                          className="absolute -top-[3px] left-0 flex w-[90%]"
                          initial={{ x: "0%", opacity: 0 }}
                          animate={{ x: "100%", opacity: [0, 1, 1, 0] }}
                          transition={{ duration: 0.85, ease: "easeInOut", repeat: Infinity }}
                        >
                          <span className="size-1.5 rounded-full bg-[#3451cd] dark:bg-blue-300" />
                        </motion.span>
                      )}
                    </span>
                  </span>
                )}
                <AnimatePresence initial={false}>
                  <motion.span
                    key={item.id}
                    aria-hidden="true"
                    initial={reduced ? false : { scale: 0.94, y: 3 }}
                    animate={{
                      scale: active && !reduced ? 1.06 : 1,
                      y: active && !reduced ? -2 : 0,
                    }}
                    transition={{ duration: reduced ? 0 : 0.23, ease: "easeOut" }}
                    className="relative grid size-[clamp(42px,18cqw,64px)] place-items-center"
                  >
                    {item.icon ?? <Artwork index={i} working={active && !reduced} />}
                    {done && (
                      <motion.span
                        initial={reduced ? false : { scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", duration: 0.28, bounce: 0.2 }}
                        className="absolute -top-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full border-2 border-[#f8f7f2] bg-emerald-700 text-white dark:border-[#292a29]"
                      >
                        <Check size={10} strokeWidth={3} />
                      </motion.span>
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="flex max-w-full min-w-0 items-center gap-1 rounded-[9px] border border-neutral-200 bg-white px-2 py-1.5 text-xs font-medium shadow-xs @max-[300px]/flow:gap-0.5 @max-[300px]/flow:px-1 @max-[300px]/flow:text-[11px] dark:border-neutral-600 dark:bg-neutral-800">
                <span className="truncate">{item.label}</span>
                {options[i].length > 1 && <ChevronDown size={12} className="shrink-0" />}
              </span>
              <select
                aria-label={labels[i]}
                disabled={busy || options[i].length < 2}
                className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
                value={item.id}
                onChange={(e) => change(keys[i], e.currentTarget.value)}
              >
                {options[i].map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
      <div className="p-3.5">
        <p className="min-h-10 text-[13px] leading-5 text-pretty whitespace-pre-wrap [overflow-wrap:anywhere]">
          {text || "Run a test to preview the result."}
        </p>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span
            role="status"
            className={`text-xs font-medium ${complete ? "text-emerald-700 dark:text-emerald-300" : failed ? "text-rose-700 dark:text-rose-300" : "text-neutral-600 dark:text-neutral-300"}`}
          >
            {status}
            {complete && <span className="sr-only">. {text}</span>}
          </span>
          <button
            type="button"
            onClick={() => (busy ? stop() : void start())}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-neutral-950 px-3 text-[13px] font-medium text-white transition-[background-color,scale] duration-150 ease-out hover:bg-neutral-700 active:scale-[.96] motion-reduce:transition-none dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            {busy ? (
              <Square size={11} fill="currentColor" />
            ) : failed ? (
              <RotateCcw size={13} />
            ) : (
              <Play size={12} fill="currentColor" />
            )}
            {busy ? "Stop" : failed ? "Retry step" : complete ? "Run again" : "Test run"}
          </button>
        </div>
      </div>
    </section>
  );
}
