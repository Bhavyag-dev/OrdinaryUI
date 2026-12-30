"use client";

import { useState, type ReactNode } from "react";
import { History, RotateCcw, Undo2 } from "lucide-react";

export interface Revision {
  id: string;
  label: string;
  preview: ReactNode;
  thumbnail?: ReactNode;
}

export interface RevisionRailProps {
  revisions: readonly Revision[];
  initialId?: string;
  onRestore?: (id: string) => void;
  className?: string;
}

/** The last entry is the initial working version unless initialId is specified. */
export function RevisionRail({
  revisions,
  initialId,
  onRestore,
  className = "",
}: RevisionRailProps) {
  const [working, setWorking] = useState(initialId);
  const [previewId, setPreviewId] = useState<string>();
  const [previous, setPrevious] = useState<string>();
  const current = revisions.find((r) => r.id === working) ?? revisions.at(-1);
  const candidate = revisions.find((r) => r.id === previewId) ?? current;
  const undoTarget = revisions.find((r) => r.id === previous);
  if (!current || !candidate)
    return (
      <p role="status" className={`text-sm ${className}`}>
        No revisions saved.
      </p>
    );
  const selected = revisions.indexOf(candidate);
  const previewing = candidate.id !== current.id;
  const action = previewing ? "Restore" : undoTarget ? "Undo" : "Current";

  function restore() {
    if (!current || !candidate) return;
    const target = previewing ? candidate : undoTarget;
    if (!target) return;
    setPrevious(previewing ? current.id : undefined);
    setWorking(target.id);
    setPreviewId(undefined);
    onRestore?.(target.id);
  }

  return (
    <section
      aria-label="Revision history"
      className={`w-full max-w-[296px] rounded-2xl border border-black/10 bg-white p-2 text-neutral-900 shadow-sm dark:border-white/15 dark:bg-neutral-900 dark:text-neutral-100 ${className}`}
    >
      <div className="overflow-hidden rounded-[10px]">{candidate.preview}</div>
      <div className="mx-1.5 flex min-h-10 items-center gap-1.5">
        <History size={14} className="shrink-0 text-neutral-500 dark:text-neutral-400" />
        <span role="status" className="mr-auto truncate text-xs font-medium">
          <span className="sr-only">{previewing ? "Previewing" : "Current version"}</span>{" "}
          {candidate.label}
        </span>
        <button
          type="button"
          onClick={restore}
          disabled={!previewing && !undoTarget}
          className="flex min-h-7 items-center gap-1 rounded-md px-1 text-xs font-medium disabled:font-normal disabled:text-neutral-600 enabled:hover:bg-neutral-500/10 dark:disabled:text-neutral-300"
        >
          {previewing ? <RotateCcw size={12} /> : undoTarget ? <Undo2 size={12} /> : null}
          {action}
        </button>
      </div>
      <div className="flex gap-1.5 overflow-x-auto p-1" role="group" aria-label="Versions">
        {revisions.map((entry, i) => (
          <button
            key={entry.id}
            type="button"
            aria-label={`Preview ${entry.label}${entry.id === current.id ? ", current" : ""}`}
            title={entry.label}
            aria-pressed={i === selected}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => setPreviewId(entry.id)}
            onKeyDown={(e) => {
              const positions: Record<string, number> = {
                ArrowLeft: i - 1,
                ArrowRight: i + 1,
                Home: 0,
                End: revisions.length - 1,
              };
              if (!Object.hasOwn(positions, e.key)) return;
              e.preventDefault();
              const next = Math.max(0, Math.min(revisions.length - 1, positions[e.key]));
              setPreviewId(revisions[next].id);
              const sibling = e.currentTarget.parentElement?.children[next];
              if (sibling instanceof HTMLButtonElement) sibling.focus();
            }}
            className="h-8 min-w-9 flex-1 basis-0 overflow-hidden rounded-md bg-neutral-100 text-[11px] opacity-65 outline-offset-2 hover:opacity-100 focus-visible:outline-offset-2 aria-pressed:opacity-100 aria-pressed:ring-1 aria-pressed:ring-current aria-pressed:ring-offset-2 dark:bg-neutral-800 dark:ring-offset-neutral-900"
          >
            <span aria-hidden="true" className="pointer-events-none grid h-full place-items-center">
              {entry.thumbnail ?? i + 1}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
