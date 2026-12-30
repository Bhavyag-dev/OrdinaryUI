"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, LoaderCircle, RotateCcw, Undo2, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface IntentButtonProps {
  label: string;
  icon?: ReactNode;
  onCommit: () => void | Promise<void>;
  onUndo?: () => void | Promise<void>;
  confirm?: boolean;
  successLabel?: string;
  disabled?: boolean;
  className?: string;
}
type Phase = "idle" | "confirm" | "saving" | "saved" | "reversing" | "failed" | "undo-failed";

export function IntentButton({
  label,
  icon,
  onCommit,
  onUndo,
  confirm = true,
  successLabel = "Done",
  disabled = false,
  className = "",
}: IntentButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const lock = useRef(false);
  const reduced = useReducedMotion();
  const main = useRef<HTMLButtonElement>(null);
  const busy = phase === "saving" || phase === "reversing";
  const cancelable = phase === "confirm" || phase === "failed";
  const saved = phase === "saved";
  const unavailable = disabled || busy || (saved && !onUndo);

  async function run(undo: boolean) {
    if (lock.current) return;
    lock.current = true;
    setPhase(undo ? "reversing" : "saving");
    try {
      await (undo ? onUndo?.() : onCommit());
      setPhase(undo ? "idle" : "saved");
    } catch {
      setPhase(undo ? "undo-failed" : "failed");
    } finally {
      lock.current = false;
    }
  }

  function activate() {
    if (unavailable) return;
    if (phase === "idle" && confirm) setPhase("confirm");
    else void run(saved || phase === "undo-failed");
  }

  function cancel() {
    if (!cancelable || disabled) return;
    setPhase("idle");
    main.current?.focus();
  }

  const labels: Record<Phase, string> = {
    idle: label,
    confirm: `Confirm ${label.toLowerCase()}`,
    saving: "Working…",
    saved: successLabel,
    reversing: "Undoing…",
    failed: "Retry",
    "undo-failed": "Retry undo",
  };
  const glyph = busy ? (
    <LoaderCircle className="motion-safe:animate-spin" size={17} />
  ) : saved || phase === "confirm" ? (
    <Check size={17} />
  ) : phase.endsWith("failed") ? (
    <RotateCcw size={16} />
  ) : (
    icon
  );
  return (
    <div
      className={`relative inline-flex max-w-full flex-col items-center gap-2 ${className}`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && cancelable) {
          e.preventDefault();
          cancel();
        }
      }}
    >
      <div className="flex max-w-full items-stretch gap-1.5">
        <button
          type="button"
          onClick={activate}
          ref={main}
          disabled={disabled}
          aria-disabled={unavailable || undefined}
          aria-busy={busy}
          aria-label={saved && onUndo ? `${successLabel} Undo` : labels[phase]}
          className="flex min-h-11 min-w-0 items-center justify-center rounded-xl border border-black bg-neutral-900 px-4 text-[14px] font-medium text-white shadow-[0_2px_3px_#0002,inset_0_1px_0_#ffffff38] hover:bg-neutral-800 aria-disabled:cursor-default disabled:opacity-50 dark:border-white/15 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={phase}
              className="flex items-center justify-center gap-2"
              initial={{ opacity: 0, y: reduced ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -4 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              {glyph}
              {labels[phase]}
              {saved && onUndo && (
                <span className="ml-1 flex items-center gap-1.5 border-l border-current/30 pl-3">
                  <Undo2 size={14} />
                  Undo
                </span>
              )}
            </motion.span>
          </AnimatePresence>
        </button>
        {cancelable && (
          <button
            type="button"
            aria-label="Cancel"
            onClick={cancel}
            disabled={disabled}
            className="grid min-h-11 w-11 shrink-0 place-items-center rounded-xl border border-black/15 bg-white text-black shadow-xs dark:border-white/20 dark:bg-neutral-800 dark:text-white"
          >
            <X size={17} />
          </button>
        )}
      </div>
      <span
        role="status"
        className={
          phase.endsWith("failed")
            ? "text-center text-xs text-red-700 dark:text-red-300"
            : "sr-only"
        }
      >
        {phase === "failed"
          ? "Couldn’t complete the action."
          : phase === "undo-failed"
            ? "The change is still in place."
            : labels[phase]}
      </span>
    </div>
  );
}
