"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Minus, Plus, Volume1, Volume2, VolumeX, Thermometer } from "lucide-react";

export interface MechanicalDialProps {
  label?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  className?: string;
}

export function MechanicalDial({
  label = "Volume",
  value,
  defaultValue = 65,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "%",
  disabled = false,
  className = "",
}: MechanicalDialProps) {
  if (!(
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    max > min &&
    Number.isFinite(step) &&
    step > 0
  )) {
    throw new RangeError("MechanicalDial requires a finite, positive range and step.");
  }
  const [local, setLocal] = useState(defaultValue);
  const [dragging, setDragging] = useState(false);
  const range = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; initial: number; moved: boolean } | null>(null);
  const end = Number((min + Math.floor((max - min) / step + 1e-9) * step).toFixed(10));
  const snap = (n: number) =>
    Math.max(min, Math.min(end, Number((min + Math.round((n - min) / step) * step).toFixed(10))));
  const current = snap(value ?? local);
  const progress = (current - min) / (end - min || 1);

  function set(n: number) {
    const next = snap(n);
    if (disabled || next === current) return;
    if (value === undefined) setLocal(next);
    onValueChange?.(next);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - start.x,
      dy = start.y - event.clientY;
    if (!start.moved && Math.hypot(dx, dy) < 3) return;
    if (!start.moved) setDragging(true);
    start.moved = true;
    set(start.initial + ((dx + dy) * (max - min)) / (event.shiftKey ? 800 : 160));
  }

  function tap(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    drag.current = null;
    setDragging(false);
    if (!start || start.moved) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.x - rect.width / 2,
      y = event.clientY - rect.y - rect.height / 2;
    if (Math.hypot(x, y) < rect.width * 0.14) return;
    const degrees = Math.atan2(x, -y) * (180 / Math.PI);
    set(min + ((degrees + 140) / 280) * (end - min));
  }

  const rotation = { transform: `rotate(${progress * 280 - 140}deg)` };
  const turn = dragging
    ? ""
    : "motion-safe:transition-transform motion-safe:duration-[180ms] motion-safe:ease-[cubic-bezier(0.2,0,0,1)]";
  const button =
    "grid h-9 min-w-8 flex-1 place-items-center rounded-[8px] border border-black/10 bg-white bg-linear-to-b from-white to-[#f2f2ef] text-neutral-800 shadow-[0_2px_2px_#14131815,inset_0_1px_white] enabled:hover:brightness-95 enabled:active:translate-y-px disabled:opacity-40 motion-safe:transition-transform dark:border-black/40 dark:from-neutral-700 dark:to-neutral-800 dark:text-white dark:shadow-[inset_0_1px_#ffffff18]";
  const Icon =
    unit === "°C" || unit === "°F"
      ? Thermometer
      : progress === 0
        ? VolumeX
        : progress < 0.5
          ? Volume1
          : Volume2;
  return (
    <div
      className={`@container flex w-full max-w-[308px] items-center gap-[5%] rounded-[24px] border border-black/10 bg-linear-to-b from-[#fffffe] to-[#edecea] p-[14px] text-[#242527] shadow-[0_15px_26px_-18px_#18171c75,0_2px_2px_#0001,inset_0_2px_#fff] select-none dark:border-white/10 dark:from-[#333437] dark:to-[#28292d] dark:text-white dark:shadow-[inset_0_1px_#ffffff18,0_10px_20px_-12px_#0008] ${disabled ? "opacity-55" : ""} ${className}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 ps-0.5">
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-600 dark:text-neutral-300">
          <Icon size={16} aria-hidden="true" />
          <span className="truncate">{label}</span>
        </div>
        <div
          aria-hidden="true"
          className="flex items-baseline gap-0.5 leading-none tracking-[-.055em] tabular-nums"
          style={{ fontSize: `clamp(16px, ${String(current).length > 3 ? 9 : 14}cqw, 38px)` }}
        >
          {current}
          <span className="text-[.48em] tracking-normal text-neutral-600 dark:text-neutral-300">
            {unit}
          </span>
        </div>
        <div aria-hidden="true" className="flex h-2.5 gap-[1.5px]">
          {Array.from({ length: 18 }, (_, i) => (
            <span
              key={i}
              className={`min-w-0 flex-1 rounded-[1px] motion-safe:transition-colors motion-safe:duration-150 ${i < Math.round(18 * progress) ? "bg-[#235afa] dark:bg-[#78afff]" : "bg-neutral-300 dark:bg-neutral-600"}`}
            />
          ))}
        </div>
        <div className="mt-1 flex gap-1 rounded-[10px] bg-black/[.055] p-[2px] shadow-[inset_0_1px_2px_#0001] dark:bg-black/25">
          <button
            type="button"
            className={button}
            aria-label={`Decrease ${label}`}
            disabled={disabled || current <= min}
            onClick={() => set(current - step)}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className={button}
            aria-label={`Increase ${label}`}
            disabled={disabled || current >= end}
            onClick={() => set(current + step)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <div
        className={`group relative aspect-square w-[56%] shrink-0 touch-none rounded-full ${disabled ? "cursor-not-allowed" : "cursor-ns-resize"}`}
        onPointerDown={(event) => {
          if (disabled || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          range.current?.focus({ preventScroll: true });
          drag.current = { x: event.clientX, y: event.clientY, initial: current, moved: false };
        }}
        onPointerMove={move}
        onPointerUp={tap}
        onLostPointerCapture={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        <input
          type="range"
          ref={range}
          aria-label={label}
          aria-valuetext={`${current}${unit}`}
          value={current}
          min={min}
          max={end}
          step={step}
          disabled={disabled}
          onChange={(event) => set(event.currentTarget.valueAsNumber)}
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
        <svg aria-hidden="true" viewBox="0 0 180 180" className="absolute inset-0 size-full">
          {Array.from({ length: 51 }, (_, i) => (
            <line
              key={i}
              x1="90"
              x2="90"
              y1={i % 5 ? 6 : 1.5}
              y2="13"
              transform={`rotate(${i * 5.6 - 140} 90 90)`}
              stroke="currentColor"
              strokeWidth={i % 5 ? 1.65 : 2.6}
              strokeLinecap="round"
              className={`${i / 50 <= progress ? "text-[#164ee9] dark:text-[#83b3ff]" : "text-black/35 dark:text-white/40"} ${dragging ? "" : "motion-safe:transition-colors motion-safe:duration-150"}`}
            />
          ))}
        </svg>
        <div
          aria-hidden="true"
          className="absolute inset-[12%] rounded-full border border-black/30 bg-[#c6c6c4] shadow-[inset_0_1px_3px_#0003,0_1px_1px_white] group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-[4px] dark:bg-[#1a1a1c] dark:shadow-[inset_0_2px_4px_#0008,0_1px_1px_#fff2]"
        >
          <div
            className="absolute inset-[4%] rounded-full motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-active:scale-[.98]"
            style={{
              background: "linear-gradient(165deg,#faf9f4,#898a8c 70%)",
              boxShadow: "0 2px 2px #0005, 0 7px 8px -3px #17171363, 0 15px 15px -10px #16161950",
            }}
          >
            <div
              className={`absolute inset-0 rounded-full ${turn}`}
              style={{
                ...rotation,
                background:
                  "repeating-conic-gradient(#ffffff9e 0deg .85deg,#20202055 1.1deg 2.2deg)",
              }}
            />
            <div
              className="absolute inset-[5%] rounded-full border border-[#fcfcf9]"
              style={{
                background:
                  "radial-gradient(circle at 52% 42%, #f7f7f3d9 5%, #efeeeacc 42%, #d7d7d5bb 100%), conic-gradient(from 35deg,#9a9b9d,#fff 16%,#bdc0c5 28%,#fff 49%,#abadae 67%,#fff 76%,#9a9b9d)",
                boxShadow:
                  "0 0 0 1px #0002, inset 1px 1px 1px white, inset -1px -2px 3px #0002,0 2px 2px #0004",
              }}
            >
              <div className={`absolute inset-0 rounded-full ${turn}`} style={rotation}>
                <span className="absolute top-[4%] left-1/2 h-[23%] w-[5%] -translate-x-1/2 rounded-full bg-[#184cf8] shadow-[inset_0_1px_2px_#021569,0_1px_1px_white]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
