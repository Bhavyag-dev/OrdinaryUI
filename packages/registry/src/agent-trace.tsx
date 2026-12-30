"use client";

import { useId, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  CircleAlert,
  CircleDashed,
  LoaderCircle,
  RotateCcw,
  Workflow,
} from "lucide-react";

export type TraceStep = {
  id: string;
  label: string;
  status: "pending" | "running" | "complete" | "failed";
  detail: string;
};

export interface AgentTraceProps {
  title?: string;
  steps: readonly TraceStep[];
  onRetry?: (id: string) => Promise<void> | void;
  className?: string;
}

const statusNames = {
  pending: "Waiting",
  running: "Running",
  complete: "Complete",
  failed: "Failed",
};
const icons = {
  pending: CircleDashed,
  running: LoaderCircle,
  complete: Check,
  failed: CircleAlert,
};

export function AgentTrace({
  title = "Agent run",
  steps,
  onRetry,
  className = "",
}: AgentTraceProps) {
  const prefix = useId();
  const [chosen, setChosen] = useState<string | null>();
  const [retrying, setRetrying] = useState<string>();
  const [error, setError] = useState<string>();
  const busy = useRef(false);
  const retryTrigger = useRef<HTMLButtonElement>(null);
  const failed = steps.find((s) => s.status === "failed");
  const current = steps.find((s) => s.status === "running");
  const active =
    chosen === null
      ? null
      : (steps.find((s) => s.id === chosen) ?? failed ?? current ?? steps.at(-1));
  const done = steps.filter((s) => s.status === "complete").length;

  async function retry(step: TraceStep, trigger: HTMLButtonElement | null) {
    if (!onRetry || busy.current) return;
    busy.current = true;
    setError(undefined);
    setRetrying(step.id);
    // The retry control disappears when its step succeeds.
    trigger?.focus({ preventScroll: true });
    try {
      await onRetry(step.id);
    } catch {
      setError(step.id);
    } finally {
      setRetrying(undefined);
      busy.current = false;
    }
  }

  return (
    <section
      aria-label={title}
      className={`w-full max-w-[310px] rounded-[20px] border border-neutral-200 bg-white px-3 pt-3 pb-2 text-neutral-900 shadow-[0_8px_18px_-12px_#20202c40] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 ${className}`}
    >
      <div className="mb-1 flex items-center gap-2 border-b border-neutral-200 px-1 pb-2.5 dark:border-neutral-700">
        <Workflow size={17} className="shrink-0 text-[#3751c6] dark:text-blue-300" />
        <strong className="truncate text-sm font-semibold">{title}</strong>
        <span
          role="status"
          className="ml-auto shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
        >
          {done} / {steps.length}
          <span className="sr-only">
            {" "}
            complete.{" "}
            {retrying
              ? "Retrying"
              : failed
                ? failed.label + " failed"
                : current
                  ? current.label + " running"
                  : ""}
          </span>
        </span>
      </div>
      {!steps.length && <p className="px-1 py-3 text-[13px]">No steps yet.</p>}
      <ol>
        {steps.map((step, i) => {
          const open = active?.id === step.id;
          const status = step.id === retrying ? "running" : step.status;
          const Icon = icons[status];
          const panel = prefix + "-step-" + i;
          const style =
            status === "complete"
              ? "bg-[#daf6ec] text-[#00604b] dark:bg-emerald-950 dark:text-emerald-300"
              : status === "failed"
                ? "bg-[#ffdfeb] text-[#a01b46] dark:bg-[#562339] dark:text-[#ffd1e5]"
                : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200";
          return (
            <li key={step.id} className="relative">
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-6 -bottom-2 left-[13.5px] w-px bg-neutral-300 dark:bg-neutral-700"
                />
              )}
              <button
                type="button"
                ref={open ? retryTrigger : undefined}
                aria-expanded={open}
                aria-controls={panel}
                onClick={() => setChosen(open ? null : step.id)}
                className="relative flex min-h-9 w-full items-center gap-2 rounded-md px-1 text-left text-[13px] hover:bg-neutral-500/5"
              >
                <span className={`grid size-5 shrink-0 place-items-center rounded-full ${style}`}>
                  <Icon
                    size={13}
                    className={status === "running" ? "motion-safe:animate-spin" : ""}
                  />
                </span>
                <span className="truncate font-medium">{step.label}</span>
                <span className="sr-only">{statusNames[status]}</span>
                <ChevronDown
                  size={14}
                  className={`ml-auto shrink-0 text-neutral-500 motion-safe:transition-transform dark:text-neutral-400 ${open ? "rotate-180" : ""}`}
                />
              </button>
              <div
                id={panel}
                hidden={!open}
                className={`mr-1 mb-1 ml-8 rounded-[10px] px-2.5 py-2 text-xs leading-[1.5] motion-safe:transition-colors ${status === "failed" ? "bg-[#fff0f4] text-[#7a1736] dark:bg-[#41182a] dark:text-[#ffd4e0]" : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"}`}
              >
                <div className="max-h-20 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {retrying === step.id ? "Running this step again…" : step.detail}
                </div>
                {error === step.id && status === "failed" && (
                  <p role="alert" className="pt-1 text-red-700 dark:text-red-300">
                    Retry failed. Try again.
                  </p>
                )}
                {step.status === "failed" && onRetry && (
                  <button
                    type="button"
                    disabled={!!retrying}
                    className="mt-1.5 flex min-h-7 items-center gap-1.5 rounded-[7px] bg-white px-2.5 font-medium text-neutral-900 shadow-xs ring-1 ring-black/10 hover:bg-neutral-50 disabled:opacity-60 dark:bg-neutral-800 dark:text-neutral-100 dark:ring-white/20 dark:hover:bg-neutral-700"
                    onClick={() => void retry(step, retryTrigger.current)}
                  >
                    <RotateCcw size={12} />
                    {retrying === step.id ? "Retrying…" : "Retry"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
