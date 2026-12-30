"use client";

import { useRef, useState, type PointerEvent } from "react";
import { AudioLines, RotateCcw } from "lucide-react";

export type SignalSelection = { start: number; end: number; peak: number };
type Range = readonly [number, number];
export interface SignalWindowProps {
  samples: readonly number[];
  duration: number;
  label?: string;
  initialRange?: Range;
  onChange?: (selection: SignalSelection) => void;
  className?: string;
}

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));

function bounds([start, end]: Range, size: number): Range {
  const lo = clamp(Math.round(start), 0, size - 1);
  return [lo, clamp(Math.round(end), lo + 1, size)];
}

function peakOf(values: readonly number[], start: number, end: number) {
  let peak = 0;
  for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(values[i]));
  return peak;
}

/** Sample indices are zero-based. The right boundary is exclusive. */
export function SignalWindow({
  samples,
  duration,
  label = "Signal",
  initialRange,
  onChange,
  className = "",
}: SignalWindowProps) {
  const n = samples.length;
  const [selection, setSelection] = useState<Range>();
  const drag = useRef<{
    part: "start" | "end" | "window";
    at: number;
    original: Range;
    id: number;
  } | null>(null);
  const initial = initialRange ?? ([n * 0.23, n * 0.72] as const);
  if (!n)
    return (
      <p role="status" className={`text-sm ${className}`}>
        No samples to display.
      </p>
    );
  if (
    !Number.isFinite(duration) ||
    duration <= 0 ||
    samples.some((v) => !Number.isFinite(v) || Math.abs(v) > 1) ||
    initial.some((v) => !Number.isFinite(v))
  ) {
    throw new RangeError("Use a positive duration, finite bounds and amplitudes from −1 to 1.");
  }
  const [start, end] = bounds(selection ?? initial, n);
  const seconds = (i: number) => ((i * duration) / n).toFixed(2) + "s";
  const percent = (i: number) => (i * 100) / n + "%";
  const peak = peakOf(samples, start, end);
  // Preserve short transients when drawing long recordings in a narrow space.
  const count = Math.min(n, 96);
  const bars = Array.from({ length: count }, (_, i) => {
    const a = Math.floor((i * n) / count);
    const b = Math.floor(((i + 1) * n) / count);
    return { strength: peakOf(samples, a, b), active: b > start && a < end };
  });

  function update(next: Range) {
    const [a, b] = bounds(next, n);
    if (a === start && b === end) return;
    setSelection([a, b]);
    onChange?.({ start: a, end: b, peak: peakOf(samples, a, b) });
  }
  function position(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return clamp(Math.round(((e.clientX - box.left) * n) / box.width), 0, n);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || e.pointerId !== gesture.id) return;
    const at = position(e);
    const [a, b] = gesture.original;
    if (gesture.part === "window") {
      const offset = clamp(at - gesture.at, -a, n - b);
      update([a + offset, b + offset]);
    } else if (gesture.part === "start") update([Math.min(at, b - 1), b]);
    else update([a, Math.max(at, a + 1)]);
  }
  function handle(isStart: boolean) {
    const value = isStart ? start : end;
    return (
      <label
        style={{ left: percent(value) }}
        className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[#ffa166]"
      >
        <input
          type="range"
          aria-label={isStart ? "Selection start" : "Selection end"}
          aria-valuetext={seconds(value)}
          min={isStart ? 0 : start + 1}
          max={isStart ? end - 1 : n}
          value={value}
          onChange={(e) =>
            update(isStart ? [Number(e.target.value), end] : [start, Number(e.target.value)])
          }
          className="peer absolute h-full w-4 -translate-x-1/2 opacity-0"
        />
        <span className="absolute top-1/2 left-1/2 grid h-6 w-2.5 -translate-1/2 place-items-center rounded-[3px] bg-[#ffa166] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white">
          <span className="h-2.5 w-px bg-[#702d13]" />
        </span>
      </label>
    );
  }

  return (
    <section
      aria-label={label + " selection"}
      className={`w-full max-w-[318px] rounded-2xl border border-black bg-[#1b1b1b] px-4 pt-3 pb-4 text-[#faf9f7] shadow-[0_3px_5px_#0002,inset_0_1px_#ffffff26] dark:border-white/15 ${className}`}
    >
      <div className="mb-2 flex items-center gap-2">
        <AudioLines size={16} className="shrink-0 text-[#ffa166]" />
        <span className="truncate text-[13px] font-medium">{label}</span>
        <button
          type="button"
          onClick={() => update(initial)}
          aria-label="Reset selection"
          title="Reset selection"
          className="ml-auto grid size-7 shrink-0 place-items-center rounded-md text-neutral-300 hover:bg-white/10"
        >
          <RotateCcw size={14} />
        </button>
      </div>
      <div
        className="relative h-20 touch-pan-y cursor-crosshair select-none"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          const at = position(e);
          const tolerance = Math.max(1, (n * 12) / e.currentTarget.clientWidth);
          const grip = at > start + tolerance && at < end - tolerance;
          const part = grip
            ? "window"
            : Math.abs(at - start) < Math.abs(at - end)
              ? "start"
              : "end";
          drag.current = { id: e.pointerId, part, at, original: [start, end] };
          e.currentTarget.setPointerCapture(e.pointerId);
          if (at < start || at > end) move(e);
        }}
        onPointerMove={move}
        onPointerUp={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div
          className="absolute inset-y-0 cursor-grab border-y border-[#ffa166]/40 bg-[#ff8430]/10 active:cursor-grabbing"
          style={{ left: percent(start), width: percent(end - start) }}
        />
        <svg
          viewBox={`0 0 ${count * 3} 80`}
          className="pointer-events-none h-full w-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {bars.map(({ strength, active }, i) => {
            const height = Math.max(2, Math.round(strength * 288) / 4);
            return (
              <rect
                key={i}
                x={i * 3 + 0.5}
                width={2}
                rx={1}
                y={40 - height / 2}
                height={height}
                fill={active ? "#ffa166" : "#92928f"}
              />
            );
          })}
        </svg>
        {handle(true)}
        {handle(false)}
      </div>
      <div
        aria-hidden="true"
        className="mt-2 h-1.5 opacity-70"
        style={{ background: "repeating-linear-gradient(90deg,#888 0 1px,transparent 1px 2.5%)" }}
      />
      <div
        role="status"
        className="mt-3 flex flex-wrap items-center justify-between gap-x-2 font-mono text-[11px] tabular-nums"
      >
        <span>
          {seconds(start)} – {seconds(end)}
        </span>
        <span className="text-neutral-300">
          Peak <span className="text-[#ffa166]">{Math.round(peak * 100)}%</span>
        </span>
      </div>
    </section>
  );
}
