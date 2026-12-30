"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Shuffle } from "lucide-react";

export interface PromptSlot {
  id: string;
  label: string;
  options: readonly string[];
  initial?: string;
}

export interface PromptBuilderProps {
  template: readonly (string | PromptSlot)[];
  onChange?: (prompt: string, values: Record<string, string>) => void;
  className?: string;
}

const tints = [
  "bg-[#e3dcff] text-[#462487]",
  "bg-[#c3f6e1] text-[#0c5742]",
  "bg-[#ffd6de] text-[#871c3b]",
];

function pickAlternative(options: string[]) {
  return options[Math.floor(Math.random() * options.length)];
}

function Word({ value }: { value: string }) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!node.current?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const slide = node.current.animate(
      [{ transform: "translateY(55%)" }, { transform: "translateY(0)" }],
      { duration: 220, easing: "cubic-bezier(.2,0,0,1)" },
    );
    return () => slide.cancel();
  }, [value]);
  return (
    <span className="min-w-0 truncate" ref={node}>
      {value}
    </span>
  );
}

export function PromptBuilder({ template, onChange, className = "" }: PromptBuilderProps) {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [copy, setCopy] = useState<"copied" | "manual">();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const manual = useRef<HTMLTextAreaElement>(null);
  const slots = template.filter((part) => typeof part !== "string");
  const values = Object.fromEntries(
    slots.map((slot) => {
      const value = selected[slot.id] ?? slot.initial;
      return [slot.id, value && slot.options.includes(value) ? value : (slot.options[0] ?? "")];
    }),
  );
  const build = (next: Record<string, string>) =>
    template.map((part) => (typeof part === "string" ? part : next[part.id])).join("");
  const prompt = build(values);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (copy === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
  }, [copy]);

  function update(next: Record<string, string>) {
    setCopy(undefined);
    setSelected(next);
    onChange?.(build(next), next);
  }

  function shuffle() {
    const next = { ...values };
    for (const slot of slots) {
      const other = slot.options.filter((value) => value !== values[slot.id]);
      if (other.length) next[slot.id] = pickAlternative(other);
    }
    update(next);
  }

  async function copyPrompt() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopy("copied");
      timer.current = setTimeout(() => setCopy(undefined), 1800);
    } catch {
      setCopy("manual");
    }
  }

  return (
    <section
      aria-label="Prompt builder"
      className={`w-full max-w-[328px] rounded-[20px] border border-black/10 bg-white p-4 text-neutral-900 shadow-[0_3px_0_-1px_#f9f9f9,0_3px_0_#d9d9db,0_6px_0_-1px_#f9f9f9,0_6px_0_#e2e2e4,0_13px_18px_-10px_#0002] dark:border-white/15 dark:bg-[#242426] dark:text-neutral-100 dark:shadow-[0_3px_0_-1px_#242426,0_3px_0_#48484c,0_6px_0_-1px_#242426,0_6px_0_#45454b] ${className}`}
    >
      <div className="text-[17px] leading-[2.08] tracking-[-.025em] [overflow-wrap:anywhere]">
        {template.map((part) =>
          typeof part === "string" ? (
            part
          ) : (
            <label
              key={part.id}
              className={`relative inline-flex h-7 max-w-full items-center gap-1 overflow-hidden rounded-[7px] px-2 align-middle text-[15px] leading-tight font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${tints[slots.indexOf(part) % tints.length]}`}
            >
              <Word value={values[part.id]} />
              <ChevronDown size={13} className="shrink-0" />
              <select
                aria-label={part.label}
                value={values[part.id]}
                disabled={!part.options.length}
                className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                onChange={(event) => update({ ...values, [part.id]: event.target.value })}
              >
                {part.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          ),
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5 text-[13px] font-medium">
        <button
          type="button"
          onClick={shuffle}
          disabled={!slots.some((slot) => slot.options.length > 1)}
          className="flex min-h-9 items-center gap-1.5 rounded-md px-1 text-neutral-700 hover:text-black disabled:opacity-50 motion-safe:transition-transform motion-safe:active:scale-[.96] dark:text-neutral-300 dark:hover:text-white"
        >
          <Shuffle size={15} />
          Shuffle
        </button>
        <button
          type="button"
          onClick={copyPrompt}
          aria-label={copy === "copied" ? "Copied" : "Copy prompt"}
          className="flex min-h-9 min-w-[118px] items-center justify-center gap-1.5 rounded-full bg-neutral-900 px-3 text-white hover:bg-black motion-safe:transition-transform motion-safe:active:scale-[.96] dark:bg-white dark:text-neutral-900"
        >
          {copy === "copied" ? <Check size={14} /> : <Copy size={14} />}
          <span role="status">{copy === "copied" ? "Copied" : "Copy prompt"}</span>
        </button>
      </div>
      {copy === "manual" && (
        <textarea
          ref={manual}
          readOnly
          aria-label="Select and copy this prompt"
          value={prompt}
          className="mt-3 w-full rounded-lg border border-current p-2 text-sm"
        />
      )}
    </section>
  );
}
