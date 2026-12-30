"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Globe2 } from "lucide-react";

export interface ClockZone {
  label: string;
  timeZone: string;
  /** Local start and end in whole hours, e.g. [9, 17] or [22, 6]. */
  hours?: readonly [number, number];
}

export interface OverlapClockProps {
  date: string;
  zones: readonly ClockZone[];
  initialMinute?: number;
  onChange?: (utc: string, shared: boolean) => void;
  className?: string;
}

const step = 30;
const two = (n: number) => String(n).padStart(2, "0");
const time = (minutes: number) => two(Math.floor(minutes / 60)) + ":" + two(minutes % 60);

function schedule(date: string, zones: readonly ClockZone[]) {
  const day = Date.parse(date + "T00:00:00.000Z");
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== date)
    throw new RangeError("Use a valid UTC date in YYYY-MM-DD form.");
  const formatters = zones.map(({ timeZone, hours = [9, 17] }) => {
    const [from, until] = hours;
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(until) ||
      from < 0 ||
      from > 23 ||
      until < 0 ||
      until > 24 ||
      from === until
    )
      throw new RangeError("Specify different start and end hours from 0 to 24.");
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    return (instant: number) => {
      const parts = Object.fromEntries(
        formatter.formatToParts(instant).map(({ type, value }) => [type, value]),
      );
      const hour = Number(parts.hour);
      const localDate = [parts.year, parts.month, parts.day].join("-");
      const active = from < until ? hour >= from && hour < until : hour >= from || hour < until;
      return {
        active,
        minute: hour * 60 + Number(parts.minute),
        dayOffset: localDate < date ? -1 : localDate > date ? 1 : 0,
      };
    };
  });
  // Sample UTC instants rather than applying a fixed offset across a DST change.
  return Array.from({ length: 1440 / step }, (_, i) => {
    const instant = day + i * step * 60000;
    const local = formatters.map((read) => {
      const start = read(instant);
      return { ...start, active: start.active && read(instant + (step - 1) * 60000).active };
    });
    return { utc: new Date(instant).toISOString(), local, shared: local.every((z) => z.active) };
  });
}

function Face({ minutes }: { minutes: number }) {
  const night = minutes < 360 || minutes >= 1080;
  return (
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden="true">
      <circle
        cx="16"
        cy="16"
        r="15"
        fill={night ? "#272725" : "#fafaf8"}
        stroke="#90908c"
        strokeWidth=".7"
      />
      <g stroke={night ? "#fff" : "#20201e"} strokeLinecap="round">
        {[0, 90, 180, 270].map((r) => (
          <path key={r} transform={`rotate(${r} 16 16)`} d="M16 3v1.5" opacity=".55" />
        ))}
        <path d="M16 16V9" strokeWidth="2.2" transform={`rotate(${minutes / 2} 16 16)`} />
        <path d="M16 16V5.5" strokeWidth="1.5" transform={`rotate(${minutes * 6} 16 16)`} />
      </g>
      <circle cx="16" cy="16" r="1.7" fill="#ed6829" />
    </svg>
  );
}

export function OverlapClock({
  date,
  zones,
  initialMinute = 840,
  onChange,
  className = "",
}: OverlapClockProps) {
  const slots = useMemo(() => schedule(date, zones), [date, zones]);
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(slots.length - 1, Math.round(initialMinute / step))),
  );
  if (!Number.isFinite(index)) throw new RangeError("Provide a finite UTC minute.");
  if (!zones.length)
    return (
      <p role="status" className={`text-sm ${className}`}>
        Add a time zone to compare hours.
      </p>
    );
  const current = slots[index];
  const next = slots.findIndex((s, i) => s.shared && i > index);
  const sharedIndex = next >= 0 ? next : slots.findIndex((s) => s.shared);
  function select(i: number) {
    if (i === index) return;
    setIndex(i);
    onChange?.(slots[i].utc, slots[i].shared);
  }
  return (
    <section
      aria-label="Work hours"
      className={`w-full max-w-[304px] rounded-2xl border border-black/10 bg-white px-4 pt-3 pb-2.5 text-neutral-900 shadow-xs dark:border-white/15 dark:bg-neutral-900 dark:text-neutral-100 ${className}`}
    >
      <div className="flex items-center gap-1.5 text-[12px] font-medium">
        <Globe2 size={14} />{" "}
        <time dateTime={date}>
          {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(
            Date.parse(date),
          )}
        </time>
        <time dateTime={current.utc} className="ml-auto font-mono text-[11px]">
          {time(index * step)} UTC
        </time>
      </div>
      <div className="relative my-1 flex h-8 items-center">
        <div aria-hidden="true" className="flex h-4 w-full items-center justify-between">
          {slots.map((slot, i) => (
            <span
              key={i}
              className={`w-[3px] rounded-sm ${slot.shared ? "h-4 bg-[#d46629] dark:bg-[#ffa166]" : "h-2 bg-neutral-300 dark:bg-neutral-600"}`}
            />
          ))}
        </div>
        <input
          aria-label="UTC time"
          type="range"
          min={0}
          max={slots.length - 1}
          value={index}
          aria-valuetext={time(index * step) + " UTC"}
          onChange={(e) => select(Number(e.target.value))}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize appearance-none rounded bg-transparent [forced-color-adjust:auto] [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-1.5 [&::-moz-range-thumb]:rounded-sm [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-neutral-900 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-2 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-sm [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-neutral-900 [&::-webkit-slider-thumb]:shadow-sm dark:[&::-moz-range-thumb]:border-neutral-900 dark:[&::-moz-range-thumb]:bg-white dark:[&::-webkit-slider-thumb]:border-neutral-900 dark:[&::-webkit-slider-thumb]:bg-white"
        />
      </div>
      <ul aria-live="polite" aria-atomic="true" className="grid gap-1.5">
        {zones.map(({ label, timeZone }, i) => {
          const local = current.local[i];
          return (
            <li key={timeZone + "-" + i} className="flex min-w-0 items-center gap-2 text-[13px]">
              <Face minutes={local.minute} />
              <span className="mr-auto truncate" title={label}>
                {label}
              </span>
              {local.dayOffset !== 0 && (
                <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
                  {local.dayOffset > 0 ? "+1d" : "−1d"}
                </span>
              )}
              <span className="font-mono tabular-nums">{time(local.minute)}</span>
              <span
                className={`size-1.5 shrink-0 rounded-full ${local.active ? "bg-teal-600 dark:bg-teal-400" : "bg-neutral-300 dark:bg-neutral-600"}`}
              >
                <span className="sr-only">{local.active ? "Available" : "Off hours"}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex min-h-8 flex-wrap items-center justify-between gap-x-2 border-t border-black/10 pt-1 text-xs dark:border-white/15">
        <span role="status" className="text-neutral-600 dark:text-neutral-300">
          {sharedIndex < 0
            ? "No shared time today"
            : current.shared
              ? "All available"
              : "Outside work hours"}
        </span>
        {sharedIndex >= 0 && sharedIndex !== index && (
          <button
            type="button"
            onClick={() => select(sharedIndex)}
            className="flex min-h-7 items-center gap-1 font-medium hover:underline"
          >
            {current.shared ? "Next slot" : "Find overlap"} <ArrowRight size={13} />
          </button>
        )}
      </div>
    </section>
  );
}
