"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Fingerprint, X } from "lucide-react";

export interface HoldButtonProps {
  action?: string;
  duration?: number;
  onConfirm: () => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}

type Phase = "idle" | "holding" | "ready" | "confirm" | "pending" | "done" | "error";

export function HoldButton({
  action = "publish",
  duration = 1100,
  onConfirm,
  disabled = false,
  className = "",
}: HoldButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const hint = useId();
  const press = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const ignoreClick = useRef(false);
  const hold = Math.max(400, Math.min(duration, 10000));
  const blocked = phase === "pending" || phase === "done";
  const filling = phase === "holding" || phase === "ready";

  function cancel() {
    clearTimeout(timer.current);
    press.current = null;
    setPhase("idle");
  }

  useEffect(() => {
    function blur() {
      if (press.current !== null) cancel();
    }
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("blur", blur);
      clearTimeout(timer.current);
    };
  }, []);

  async function commit() {
    if (disabled || busy.current || blocked) return;
    busy.current = true;
    setPhase("pending");
    try {
      await onConfirm();
      setPhase("done");
      timer.current = setTimeout(() => setPhase("idle"), 2000);
    } catch {
      setPhase("error");
    } finally {
      busy.current = false;
    }
  }

  const labels: Record<Phase, string> = {
    idle: `Hold to ${action}`,
    holding: "Keep holding",
    ready: "Release to confirm",
    confirm: `Confirm ${action}`,
    pending: "Working…",
    done: "Done",
    error: "Failed · Try again",
  };

  return (
    <div
      className={`relative flex max-w-full flex-col items-center gap-2 text-center ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !blocked) {
          ignoreClick.current = true;
          cancel();
          button.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (phase === "confirm" && !event.currentTarget.contains(event.relatedTarget)) cancel();
      }}
    >
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-disabled={blocked || undefined}
        aria-describedby={hint}
        className="relative isolate flex min-h-14 w-[218px] max-w-full touch-pan-y items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-black/15 bg-neutral-900 px-4 py-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_1px_#ffffff30,0_3px_0_#080808,0_7px_11px_-5px_#0004] select-none hover:bg-neutral-800 active:translate-y-0.5 disabled:opacity-50 motion-safe:transition-[translate,background-color] motion-safe:duration-150 dark:bg-neutral-50 dark:text-neutral-950 dark:shadow-[inset_0_1px_1px_#fff,0_3px_0_#adadad,0_7px_11px_-5px_#0008] dark:hover:bg-neutral-200"
        onContextMenu={(event) => {
          if (filling) event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || disabled || blocked) return;
          ignoreClick.current = false;
          if (phase === "confirm") return;
          event.currentTarget.setPointerCapture(event.pointerId);
          press.current = performance.now();
          setPhase("holding");
          timer.current = setTimeout(() => setPhase("ready"), hold);
        }}
        onPointerMove={(event) => {
          if (!event.isPrimary || press.current === null) return;
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          ) {
            ignoreClick.current = true;
            cancel();
          }
        }}
        onPointerUp={(event) => {
          if (!event.isPrimary || press.current === null) return;
          const elapsed = performance.now() - press.current;
          clearTimeout(timer.current);
          press.current = null;
          ignoreClick.current = true;
          if (elapsed >= hold) void commit();
          else setPhase(elapsed < 250 ? "confirm" : "idle");
        }}
        onLostPointerCapture={() => {
          if (press.current !== null) cancel();
        }}
        onClick={(event) => {
          if (blocked || (ignoreClick.current && event.detail !== 0)) return;
          if (phase === "confirm") void commit();
          else setPhase("confirm");
        }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 origin-left rounded-[inherit] bg-[#707070] motion-safe:transition-transform motion-safe:ease-linear motion-reduce:transition-none dark:bg-[#808080]"
          style={{
            transform: `scaleX(${filling || blocked ? 1 : 0})`,
            transitionDuration: phase === "holding" ? hold + "ms" : "180ms",
          }}
        />
        {phase === "done" || phase === "ready" ? <Check size={20} /> : <Fingerprint size={21} />}
        <span className="[overflow-wrap:anywhere]" aria-live="polite">
          {labels[phase]}
        </span>
      </button>
      <span id={hint} className="sr-only">
        Hold and release when ready, or activate twice. Escape cancels.
      </span>
      {phase === "confirm" && (
        <button
          type="button"
          className="absolute top-full mt-2 flex min-h-9 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-neutral-700 hover:bg-black/5 dark:text-neutral-200 dark:hover:bg-white/10"
          onClick={() => {
            cancel();
            button.current?.focus();
          }}
        >
          <X size={14} /> Cancel
        </button>
      )}
    </div>
  );
}
