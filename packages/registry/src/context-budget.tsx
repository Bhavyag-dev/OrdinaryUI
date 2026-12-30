"use client";

import { useState } from "react";
import { LockKeyhole } from "lucide-react";

export interface ContextSource {
  id: string;
  label: string;
  tokens: number;
  required?: boolean;
}

export interface ContextBudgetProps {
  sources: ContextSource[];
  limit: number;
  onChange?: (included: string[], tokens: number) => void;
  className?: string;
}

function total(sources: ContextSource[]) {
  return sources.reduce((sum, s) => sum + s.tokens, 0);
}

const format = (value: number) => value.toLocaleString("en-US");
const colors = ["#6251e7", "#ee5199", "#0ba588", "#3f91fa"];

export function ContextBudget({ sources, limit, onChange, className = "" }: ContextBudgetProps) {
  const [excluded, setExcluded] = useState<string[]>([]);
  if (
    !Number.isSafeInteger(limit) ||
    limit <= 0 ||
    sources.some((s) => !Number.isSafeInteger(s.tokens) || s.tokens < 0)
  ) {
    throw new RangeError("Provide a positive token limit and non-negative integer token counts.");
  }
  const included = sources.filter((s) => s.required || !excluded.includes(s.id));
  const used = total(included);
  const required = total(sources.filter((s) => s.required));
  const over = used > limit;
  const scale = Math.max(limit, used);
  const canFit = required <= limit;

  function update(ids: string[]) {
    setExcluded(ids);
    const keep = sources.filter((s) => s.required || !ids.includes(s.id));
    onChange?.(
      keep.map((s) => s.id),
      total(keep),
    );
  }

  function fit() {
    const next = [...excluded];
    let remaining = used;
    // Minimize the number of removals. Equal-sized sources keep their input order.
    for (const source of included.filter((s) => !s.required).sort((a, b) => b.tokens - a.tokens)) {
      if (remaining <= limit) break;
      next.push(source.id);
      remaining -= source.tokens;
    }
    update(next);
  }

  return (
    <section
      aria-label="Context budget"
      className={`w-full max-w-[310px] rounded-[20px] border border-black/10 bg-white p-4 text-sm text-neutral-900 shadow-[0_8px_18px_-12px_#20202c40] dark:border-white/15 dark:bg-neutral-900 dark:text-neutral-100 ${className}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <strong className="font-semibold">Context window</strong>
        <span className="font-mono text-[11px] tracking-tight tabular-nums">
          {format(used)} / {format(limit)}
        </span>
      </div>
      <div
        aria-hidden="true"
        className="relative my-3 flex h-5 overflow-hidden rounded-[6px] bg-neutral-100 dark:bg-neutral-800"
      >
        {sources.map((s, i) => (
          <div
            key={s.id}
            className="h-full shrink-0 motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.2,0,0,1)]"
            style={{
              width: `${included.includes(s) ? (s.tokens / scale) * 100 : 0}%`,
              backgroundColor: colors[i % colors.length],
            }}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              "repeating-linear-gradient(90deg, transparent 0 calc(4% - 1.5px), #ffffff5c calc(4% - 1.5px) 4%)",
          }}
        />
        {over && (
          <div
            className="absolute inset-y-0 right-0 border-l-2 border-neutral-900 dark:border-white"
            style={{
              width: `${((used - limit) / scale) * 100}%`,
              background: "repeating-linear-gradient(-45deg,#ffbed1 0 3px,#bd234e 3px 5px)",
            }}
          />
        )}
      </div>
      {!sources.length && <p className="py-2 text-[13px]">No sources attached.</p>}
      {sources.map((s, i) => (
        <label key={s.id} className="flex min-h-8 items-center gap-2 text-[13px]">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-[3px]"
            style={{ background: colors[i % colors.length] }}
          />
          <span className="mr-auto truncate">{s.label}</span>
          <span className="font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
            {format(s.tokens)}
          </span>
          {s.required ? (
            <span className="grid size-5 place-items-center">
              <LockKeyhole size={13} />
              <span className="sr-only">Required</span>
            </span>
          ) : (
            <input
              type="checkbox"
              checked={included.includes(s)}
              className="mx-0.5 size-4 cursor-pointer accent-[#533cdc] dark:accent-[#c4b9ff]"
              onChange={(event) =>
                update(
                  event.target.checked ? excluded.filter((id) => id !== s.id) : [...excluded, s.id],
                )
              }
            />
          )}
        </label>
      ))}
      <div className="mt-2 flex min-h-9 flex-wrap items-center justify-between gap-x-2 border-t border-black/10 pt-2 text-xs dark:border-white/15">
        <span
          role="status"
          className={
            over ? "text-red-700 dark:text-red-300" : "text-neutral-600 dark:text-neutral-300"
          }
        >
          {!canFit
            ? "Required sources exceed limit"
            : over
              ? `${format(used - limit)} tokens over`
              : `${format(limit - used)} tokens left`}
        </span>
        {over && canFit ? (
          <button
            type="button"
            onClick={fit}
            className="min-h-8 rounded-lg bg-[#eeeafd] px-2.5 font-medium text-[#50339f] hover:bg-[#e3dcfd] dark:bg-[#3b305b] dark:text-[#e4dbff] dark:hover:bg-[#493c70]"
          >
            Fit to limit
          </button>
        ) : (
          included.length < sources.length && (
            <button
              type="button"
              className="min-h-8 rounded-lg bg-neutral-100 px-2.5 font-medium hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700"
              onClick={() => update([])}
            >
              Select all
            </button>
          )
        )}
      </div>
    </section>
  );
}
