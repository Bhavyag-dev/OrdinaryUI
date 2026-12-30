"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Clipboard, CodeXml, FileText } from "lucide-react";

export type Patch = { id: string; before: string; after: string };
export interface PatchReviewProps {
  filename: string;
  parts: readonly (Patch | string)[];
  onChange?: (result: string, accepted: string[]) => void;
  className?: string;
}

/** Strings are unchanged text. Each patch replaces exactly one segment in order. */
export function PatchReview({ filename, parts, onChange, className = "" }: PatchReviewProps) {
  const patches = parts.filter((part): part is Patch => typeof part !== "string");
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<Map<string, boolean>>(() => new Map());
  const [preview, setPreview] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const current = Math.min(index, patches.length - 1);
  const patch = patches[current];

  function merge(selection: Map<string, boolean>) {
    return parts
      .map((part) =>
        typeof part === "string" ? part : selection.get(part.id) ? part.after : part.before,
      )
      .join("");
  }
  const result = merge(choices);
  const reviewed = patches.filter((p) => choices.has(p.id)).length;

  function choose(accept: boolean) {
    const next = new Map(choices);
    next.set(patch.id, accept);
    setChoices(next);
    setCopy("idle");
    const remaining = patches.findIndex((p, i) => i > current && !next.has(p.id));
    const target = remaining >= 0 ? remaining : patches.findIndex((p) => !next.has(p.id));
    if (target >= 0) setIndex(target);
    onChange?.(
      merge(next),
      patches.filter((p) => next.get(p.id)).map((p) => p.id),
    );
  }
  async function copyResult() {
    try {
      await navigator.clipboard.writeText(result);
      setCopy("copied");
    } catch {
      setCopy("manual");
      setPreview(true);
    }
  }

  const icon =
    "grid size-7 shrink-0 place-items-center rounded-md hover:bg-white/10 disabled:opacity-35";
  const option =
    "min-h-8 rounded-lg border border-neutral-600 px-2.5 text-[12px] font-medium hover:border-neutral-400 aria-pressed:border-neutral-50 aria-pressed:bg-neutral-100 aria-pressed:text-neutral-950";
  return (
    <section
      aria-label={filename + " changes"}
      className={`w-full max-w-[330px] overflow-hidden rounded-2xl border border-black bg-[#1e1e20] text-neutral-100 shadow-md dark:border-white/15 ${className}`}
    >
      <div className="flex min-h-11 items-center gap-2 border-b border-white/10 px-3">
        <CodeXml size={15} className="text-neutral-400" />
        <span className="mr-auto truncate font-mono text-xs">{filename}</span>
        <button
          type="button"
          onClick={() => setPreview(!preview)}
          disabled={!patch}
          className="flex min-h-8 items-center gap-1.5 rounded-md px-1.5 text-[12px] text-neutral-200 hover:bg-white/10"
        >
          <FileText size={13} />
          {preview ? "Changes" : "Result"}
        </button>
        <button
          type="button"
          onClick={copyResult}
          className={icon}
          aria-label="Copy result"
          title="Copy result"
        >
          {copy === "copied" ? <Check size={15} /> : <Clipboard size={15} />}
        </button>
      </div>
      <div role="status" className="sr-only">
        {copy === "copied" ? "Copied result" : `${reviewed} of ${patches.length} reviewed`}
      </div>
      {!patch || preview ? (
        <div className="px-3 py-2">
          <textarea
            readOnly
            onFocus={(e) => e.target.select()}
            aria-label="Merged result"
            value={result}
            className="block min-h-[96px] w-full resize-y rounded-md font-mono text-[12px] leading-6"
          />
          <p className="pt-1 text-[11px] text-neutral-300">
            {copy === "manual"
              ? "Select the result to copy it manually."
              : !patch
                ? "No proposed changes."
                : reviewed === patches.length
                  ? "All changes reviewed."
                  : "Unreviewed lines keep their original text."}
          </p>
        </div>
      ) : (
        <>
          <div
            aria-live="polite"
            aria-atomic="true"
            className="my-3 max-h-40 overflow-auto font-mono text-[12px] leading-5 whitespace-pre-wrap [overflow-wrap:anywhere]"
          >
            <div className="flex gap-2 bg-[#3b2226] px-3 py-1 text-[#ffb7b7]">
              <span aria-hidden="true">−</span>
              <span>
                <span className="sr-only">Original </span>
                {patch.before || "(empty)"}
              </span>
            </div>
            <div className="flex gap-2 bg-[#193427] px-3 py-1 text-[#a9f3c7]">
              <span aria-hidden="true">+</span>
              <span>
                <span className="sr-only">Proposed </span>
                {patch.after || "(empty)"}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-y-2 px-2.5 pb-3">
            <div className="flex items-center">
              <button
                type="button"
                aria-label="Previous change"
                className={icon}
                onClick={() => setIndex(current - 1)}
                disabled={current < 1}
              >
                <ChevronLeft size={14} />
              </button>
              <span className="font-mono text-[11px] tabular-nums">
                {current + 1}/{patches.length}
              </span>
              <button
                type="button"
                aria-label="Next change"
                className={icon}
                onClick={() => setIndex(current + 1)}
                disabled={current === patches.length - 1}
              >
                <ChevronRight size={14} />
              </button>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                aria-pressed={choices.get(patch.id) === false}
                className={option}
                onClick={() => choose(false)}
              >
                Keep
              </button>
              <button
                type="button"
                aria-pressed={choices.get(patch.id) === true}
                className={option}
                onClick={() => choose(true)}
              >
                Apply
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
