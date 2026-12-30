"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Pause, Terminal } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
const week = [1, 2, 3, 4, 5, 6, 0] as const;
export type Weekday = (typeof week)[number];
export type AgentPlan = { enabled: boolean; days: readonly Weekday[]; minute: number };
export type AgentScheduleProps = {
  title?: string;
  value?: AgentPlan;
  defaultValue?: AgentPlan;
  onChange?: (plan: AgentPlan, cron: string | null) => void;
  className?: string;
};

const morning: AgentPlan = { enabled: true, days: [1, 2, 3, 4, 5], minute: 510 };
function normalize(plan: AgentPlan): AgentPlan {
  const minute = Number.isFinite(plan.minute)
    ? Math.min(1425, Math.max(0, Math.round(plan.minute / 15) * 15))
    : 0;
  return {
    minute,
    enabled: plan.enabled,
    days: week.filter((day) => plan.days.includes(day)),
  };
}

// Standard five-field cron in UTC. Sunday is 0. Never turn an empty selection into every day.
export function agentCron(plan: AgentPlan) {
  const { minute, days, enabled } = normalize(plan);
  if (!enabled || !days.length) return null;
  const ordered = [...days].sort((a, b) => a - b);
  const ranges: string[] = [];
  for (let i = 0; i < ordered.length; i++) {
    const start = ordered[i];
    while (ordered[i + 1] === ordered[i] + 1) i++;
    const end = ordered[i];
    ranges.push(start === end ? String(start) : `${start}-${end}`);
  }
  const schedule = days.length === 7 ? "*" : ranges.join(",");
  return `${minute % 60} ${Math.floor(minute / 60)} * * ${schedule}`;
}

function Sky({ minute }: { minute: number }) {
  const id = useId();
  const reduced = useReducedMotion();
  const night = minute < 360 || minute >= 1080;
  const phase = ((minute + 360) % 720) / 720;
  const height = Math.sin(phase * Math.PI);
  // Tie twilight to the selected minute so the sky and clock change contrast together.
  const twilight = Math.max(0, 1 - height * 2.5);
  const shade = night ? 1 - twilight * 0.2 : twilight * 0.42;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-linear-to-b from-[#b6d8ff] to-[#fff9dc]"
    >
      <div
        className="absolute inset-0 bg-linear-to-b from-[#ffd3a1] via-[#ffdfaf] to-[#ff9770]"
        style={{ opacity: 1 - height }}
      />
      <div
        className="absolute inset-0 bg-linear-to-b from-[#101838] via-[#2e3978] to-[#9790bf]"
        style={{ opacity: shade }}
      />
      <div
        className="absolute inset-0"
        style={{
          transform: `translate3d(${59 + 23 * phase}%, ${78 - 34 * height}%, 0)`,
          opacity: Math.min(1, height * 5),
        }}
      >
        <svg
          viewBox="0 0 56 56"
          className="w-[16%] min-w-10 -translate-1/2 overflow-visible @max-[285px]/schedule:mt-1"
        >
          {night ? (
            <path d="M37 5A25 25 0 1 0 51 38A23 23 0 0 1 37 5" fill="#fff7dc" />
          ) : (
            <>
              <circle cx="28" cy="28" r="38" fill="#fff7dd" opacity=".36" />
              <circle cx="28" cy="28" r="28" fill="#ffad27" />
              <circle cx="28" cy="28" r="28" fill={`url(#${id}-paper)`} opacity=".45" />
            </>
          )}
        </svg>
      </div>
      <svg viewBox="0 0 340 130" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <defs>
          <pattern id={id + "-paper"} width="3" height="3" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r=".57" fill="#fffce4" />
          </pattern>
          <pattern
            id={id + "-hatch"}
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(36)"
          >
            <path d="M0 0V4" stroke="#ceeeff" strokeWidth="1.4" opacity=".38" />
          </pattern>
          <path
            id={id + "-ridge"}
            d="M0 106L27 98 45 99 70 104 98 98 119 101 143 95 165 87 180 80 193 84 213 76 222 79 255 69 265 70 287 54 293 58 302 58 328 73 340 75V131H0Z"
          />
          <path
            id={id + "-hill"}
            d="M0 114Q26 98 58 105T130 109Q189 94 222 106T301 111L340 103V131H0Z"
          />
        </defs>
        {night ? (
          <g fill="#fffde8">
            {[
              [159, 40],
              [202, 15],
              [214, 37],
              [238, 12],
              [278, 26],
              [313, 49],
              [180, 55],
              [328, 60],
              [205, 59],
            ].map(([x, y], i) => (
              <circle key={x} cx={x} cy={y} r={i % 3 === 0 ? 1.15 : 0.65} />
            ))}
          </g>
        ) : (
          <motion.g
            className="@max-[300px]/schedule:hidden"
            initial={{ x: 0, y: 0 }}
            animate={reduced ? { x: 0, y: 0 } : { x: 11, y: -3 }}
            transition={{ duration: 3.2, ease: "easeOut" }}
            fill="#273952"
          >
            <path d="M148 56q4-.7 7 1.6q2-3.1 7-3.6q-4.8 1.4-6.7 5.8Q152 56.8 148 56Z" />
            <path d="M166 43q3-.5 5 1q1-2 5-2.6q-3.5 1.7-4.6 4.7Q169 43.9 166 43Z" />
            <path d="M174 61q3 0 4.2 1.6q1.4-1.8 4.1-1.9q-2.4 1.2-4 3.5Q176 62 174 61Z" />
          </motion.g>
        )}
        <use href={"#" + id + "-ridge"} fill={night ? "#586397" : "#87a8bc"} />
        <use href={"#" + id + "-ridge"} fill={`url(#${id}-paper)`} />
        <path
          d="M167 87 180 80 190 83 179 84 172 88 174 84ZM237 75 255 69 265 70 287 54 293 58 302 58 318 68 301 62 294 66 285 59 276 68 276 64 264 75 255 72 240 79Z"
          fill={night ? "#bfcdf7" : "#fffbe9"}
        />
        <path
          d="M0 103Q37 109 69 107Q94 104 118 106L155 101 166 103 198 91 234 89 255 83 279 89 304 79 340 81V130H0Z"
          fill={night ? "#303f73" : "#458087"}
        />
        <use href={"#" + id + "-hill"} fill={night ? "#182b57" : "#185864"} />
        <use href={"#" + id + "-hill"} fill={`url(#${id}-hatch)`} />
        <path
          d="M0 121Q48 108 104 118T218 116Q255 113 286 101L306 102 340 89V132H0Z"
          fill={night ? "#111831" : "#103943"}
        />
        <path
          d="M144 136Q221 127 243 120L277 113 311 97 340 94V131Z"
          fill={`url(#${id}-paper)`}
          opacity=".5"
        />
      </svg>
    </div>
  );
}

export function AgentSchedule({
  title = "Morning brief",
  value,
  defaultValue = morning,
  onChange,
  className = "",
}: AgentScheduleProps) {
  const [local, setLocal] = useState(defaultValue);
  const plan = normalize(value ?? local);
  const { enabled, days: chosen, minute } = plan;
  const cron = agentCron(plan);
  const hours = String(Math.floor(minute / 60)).padStart(2, "0");
  const time = hours + ":" + String(minute % 60).padStart(2, "0");
  const night = minute < 360 || minute >= 1080;
  const [copied, setCopied] = useState("");
  const expression = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState("");
  const latest = useRef(0);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 1700);
    return () => clearTimeout(timer);
  }, [copied]);

  function change(patch: Partial<AgentPlan>) {
    latest.current++;
    setCopied("");
    setManual("");
    const next = normalize({ ...plan, ...patch });
    if (!value) setLocal(next);
    onChange?.(next, agentCron(next));
  }

  async function copy() {
    if (!cron) return;
    const request = ++latest.current;
    try {
      await navigator.clipboard.writeText(cron);
      if (request === latest.current) setCopied(cron);
    } catch {
      if (request !== latest.current) return;
      setManual(cron);
      expression.current?.focus({ preventScroll: true });
      expression.current?.select();
    }
  }

  return (
    <section
      aria-label={title + " schedule"}
      className={`@container/schedule w-full max-w-[356px] overflow-hidden rounded-[22px] border border-neutral-200 bg-white text-neutral-950 shadow-[0_2px_4px_#00000006,0_8px_20px_-12px_#14132b24] dark:border-neutral-700 dark:bg-[#202125] dark:text-neutral-50 ${className}`}
    >
      <div
        className={`relative isolate h-[128px] overflow-hidden ${night ? "text-white" : "text-[#142038]"}`}
      >
        <div
          className={`absolute inset-0 -z-10 transition-[filter] duration-300 motion-reduce:transition-none ${enabled ? "" : "grayscale"}`}
        >
          <Sky minute={minute} />
        </div>
        <div className="flex items-center justify-between gap-2 px-4 pt-2.5">
          <strong
            title={title}
            className="max-w-[59%] truncate text-[15px] font-semibold tracking-[-.035em]"
          >
            {title}
          </strong>
          <button
            type="button"
            role="switch"
            aria-label="Enable schedule"
            aria-checked={enabled}
            className="grid h-8 w-10 shrink-0 place-items-center rounded-full"
            onClick={() => change({ enabled: !enabled })}
          >
            <span
              className={`flex h-[22px] w-[38px] items-center rounded-full p-[3px] transition-colors motion-reduce:transition-none ${enabled ? "bg-[#153f40] ring-1 ring-white/30" : "bg-neutral-500"}`}
            >
              <span
                className={`size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none ${enabled ? "translate-x-4" : ""}`}
              />
            </span>
          </button>
        </div>
        <div className="flex items-baseline gap-2 px-4">
          <span className="text-[clamp(24px,10.6cqw,36px)] leading-[1.16] font-medium tracking-[-.065em] tabular-nums">
            {time}
          </span>
          <span className="text-xs font-semibold">UTC</span>
        </div>
      </div>

      <div className="px-3.5 pb-2">
        <label className="relative flex h-10 cursor-ew-resize items-center rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-blue-500">
          <span
            aria-hidden="true"
            className="pointer-events-none relative mx-2 flex h-6 flex-1 items-center justify-between"
          >
            {Array.from({ length: 49 }, (_, i) => (
              <span
                key={i}
                className={`w-px rounded-full ${i % 6 === 0 ? "h-3.5" : "h-1.5"} ${i / 48 <= minute / 1425 ? "bg-neutral-700 dark:bg-neutral-200" : "bg-neutral-300 dark:bg-neutral-600"}`}
              />
            ))}
            <span
              style={{ left: `${(minute / 1425) * 100}%` }}
              className="absolute h-[22px] w-3 -translate-x-1/2 rounded-md border-2 border-white bg-[#144e55] shadow-[0_1px_4px_#0004] ring-1 ring-black/15 dark:border-neutral-900 dark:bg-[#90e0d4]"
            />
          </span>
          <input
            type="range"
            aria-label="Run time in UTC"
            aria-valuetext={time + " UTC"}
            min={0}
            max={1425}
            step={15}
            value={minute}
            onChange={(e) => change({ minute: e.currentTarget.valueAsNumber })}
            className="absolute inset-0 size-full cursor-ew-resize opacity-0"
          />
        </label>
        <div role="group" aria-label="Run on" className="flex items-center justify-between gap-1">
          {week.map((day) => {
            const on = chosen.includes(day);
            return (
              <button
                type="button"
                key={day}
                title={days[day]}
                aria-label={days[day]}
                aria-pressed={on}
                onClick={() =>
                  change({ days: on ? chosen.filter((d) => d !== day) : [...chosen, day] })
                }
                className={`grid aspect-square max-w-10 flex-1 place-items-center rounded-full text-[13px] font-medium transition-[background-color,scale,color] duration-150 ease-out hover:scale-[1.04] active:scale-[.96] motion-reduce:transition-none ${on ? "bg-[#173f42] text-white dark:bg-[#bcf0e4] dark:text-[#123437]" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-600"}`}
              >
                {days[day][0]}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex min-h-9 items-center justify-between gap-1 text-xs text-neutral-600 dark:text-neutral-300">
          {cron ? (
            <>
              <label className="flex min-w-0 flex-1 items-center gap-1.5">
                <Terminal size={14} className="shrink-0 @max-[275px]/schedule:hidden" />
                <input
                  ref={expression}
                  onFocus={(e) => e.currentTarget.select()}
                  value={cron}
                  readOnly
                  aria-label="UTC cron expression"
                  className="min-w-0 w-full rounded-sm font-mono text-xs @max-[275px]/schedule:text-[11px]"
                />
              </label>
              <button
                type="button"
                onClick={() => void copy()}
                aria-label="Copy cron expression"
                className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg px-1.5 font-medium text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-700"
              >
                {copied === cron ? <Check size={14} /> : <Copy size={14} />}
                <span role="status">
                  {copied === cron ? (
                    "Copied"
                  ) : manual === cron ? (
                    "Copy manually"
                  ) : (
                    <>
                      Copy<span className="@max-[275px]/schedule:hidden"> cron</span>
                    </>
                  )}
                </span>
              </button>
            </>
          ) : (
            <p role="status" className="flex items-center gap-1.5 px-1">
              <Pause size={14} />
              {!enabled ? "Schedule paused" : "Choose at least one day"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
