"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SplitAction {
  id: string;
  label: string;
  icon?: ReactNode;
}

export interface SplitButtonProps {
  actions: readonly SplitAction[];
  defaultId?: string;
  onAction: (id: string) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}

export function SplitButton({
  actions,
  defaultId,
  onAction,
  disabled = false,
  className = "",
}: SplitButtonProps) {
  const [selected, setSelected] = useState(defaultId);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const [status, setStatus] = useState<"idle" | "running" | "done" | "failed">("idle");
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  const index = Math.max(
    0,
    actions.findIndex((a) => a.id === selected),
  );
  const action = actions[index];

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    const menu = list.current;
    menu?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    const pop =
      menu?.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? menu.animate(
            [
              { opacity: 0, transform: "scale(.97)" },
              { opacity: 1, transform: "scale(1)" },
            ],
            { duration: 160, easing: "ease-out" },
          )
        : undefined;
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      pop?.cancel();
    };
  }, [open]);

  if (!action) return null;

  function show() {
    const rect = toggle.current!.getBoundingClientRect();
    setAbove(
      innerHeight - rect.bottom < Math.min(actions.length * 40 + 24, 230) &&
        rect.top > innerHeight - rect.bottom,
    );
    setOpen(true);
  }

  async function run() {
    if (disabled || status === "running") return;
    clearTimeout(timer.current);
    setOpen(false);
    setStatus("running");
    try {
      await onAction(action.id);
      setStatus("done");
      timer.current = setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("failed");
    }
  }

  const button =
    "flex min-h-12 items-center justify-center gap-2 px-4 hover:bg-white/10 focus-visible:-outline-offset-4 focus-visible:outline-white disabled:cursor-not-allowed motion-safe:transition-[background-color,scale] motion-safe:enabled:active:scale-[.96]";
  return (
    <div
      ref={root}
      className={`relative w-fit max-w-full text-[14px] font-medium ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div
        className={`flex overflow-hidden rounded-[14px] border border-[#173bc1] bg-linear-to-b from-[#345ff9] to-[#1e42cf] text-white shadow-[inset_0_1px_1px_#ffffff50,0_3px_0_#1837aa,0_8px_15px_-6px_#1735d065] ${disabled ? "opacity-50" : ""}`}
      >
        <button
          type="button"
          className={`${button} min-w-0`}
          disabled={disabled}
          aria-disabled={status === "running" || undefined}
          onClick={run}
        >
          {status === "done" ? <Check size={17} /> : action.icon}
          <span className="truncate">{action.label}</span>
        </button>
        <button
          type="button"
          ref={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Choose action"
          aria-controls={open ? id : undefined}
          disabled={disabled || status === "running"}
          className={`${button} w-11 shrink-0 border-s border-white/30`}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              show();
            }
          }}
        >
          <ChevronDown
            size={17}
            className={`motion-safe:transition-transform motion-safe:duration-200 ${open ? "rotate-180" : ""}`}
          />
        </button>
      </div>
      {open && !disabled && (
        <div
          ref={list}
          role="menu"
          id={id}
          aria-label="Available actions"
          className={`absolute end-0 z-20 grid max-h-[min(220px,40vh)] w-max min-w-full max-w-[min(85vw,285px)] overflow-y-auto overscroll-contain rounded-[15px] border border-black/10 bg-white p-1 shadow-lg dark:border-white/15 dark:bg-neutral-800 ${above ? "bottom-full mb-2 origin-bottom-right" : "top-full mt-2 origin-top-right"}`}
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              setOpen(false);
              toggle.current?.focus();
              return;
            }
            const items = Array.from(event.currentTarget.querySelectorAll("button"));
            const pos = items.indexOf(document.activeElement as HTMLButtonElement);
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? items.length - 1
                  : event.key === "ArrowDown"
                    ? pos + 1
                    : event.key === "ArrowUp"
                      ? pos - 1
                      : null;
            if (next !== null) {
              event.preventDefault();
              items[(next + items.length) % items.length].focus();
            }
          }}
        >
          {actions.map((item, i) => (
            <button
              key={item.id}
              role="menuitemradio"
              type="button"
              aria-checked={i === index}
              tabIndex={i === index ? 0 : -1}
              className="flex min-h-10 items-center gap-2 rounded-[10px] px-3 text-start text-[13px] text-neutral-900 hover:bg-neutral-100 focus:bg-neutral-100 focus-visible:-outline-offset-2 dark:text-neutral-50 dark:hover:bg-neutral-700 dark:focus:bg-neutral-700"
              onClick={() => {
                setSelected(item.id);
                setStatus("idle");
                setOpen(false);
                toggle.current?.focus();
              }}
            >
              {item.icon}
              <span className="me-auto [overflow-wrap:anywhere]">{item.label}</span>
              {i === index ? <Check size={14} /> : <span className="size-3.5" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
      <span
        role="status"
        className={
          status === "failed"
            ? "absolute inset-x-0 top-full mt-3 text-center text-sm text-red-700 dark:text-red-300"
            : "sr-only"
        }
      >
        {status === "failed"
          ? "Failed. Try again."
          : status === "running"
            ? "Working…"
            : status === "done"
              ? "Done"
              : ""}
      </span>
    </div>
  );
}
