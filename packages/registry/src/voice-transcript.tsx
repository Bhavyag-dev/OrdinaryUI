"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, Check, Copy, Pause, Play, RotateCcw } from "lucide-react";

export interface TimedWord {
  text: string;
  start: number;
}

export interface VoiceTranscriptProps {
  words: readonly TimedWord[];
  duration: number;
  samples?: readonly number[];
  label?: string;
  autoPlay?: boolean;
  loop?: boolean;
  currentTime?: number;
  playing?: boolean;
  onSeek?: (time: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  className?: string;
}

function clock(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

// Timestamps are sorted. Keep seeks cheap for long recordings.
function activeIndex(words: readonly TimedWord[], time: number) {
  let start = 0,
    end = words.length;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (words[middle].start <= time) start = middle + 1;
    else end = middle;
  }
  return start - 1;
}

export function VoiceTranscript({
  words,
  duration,
  samples,
  label = "Voice prompt",
  autoPlay = false,
  loop = false,
  currentTime,
  playing,
  onSeek,
  onPlayingChange,
  className = "",
}: VoiceTranscriptProps) {
  const [run, setRun] = useState(autoPlay);
  const [position, setPosition] = useState(0);
  const [copy, setCopy] = useState<"copied" | "manual">();
  const cursor = useRef(0);
  const root = useRef<HTMLElement>(null);
  const transcript = useRef<HTMLParagraphElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  const controlled = currentTime !== undefined;
  const active = playing ?? run;
  const time = Math.min(duration, Math.max(0, currentTime ?? position));
  const index = activeIndex(words, time);
  const hasWords = words.length > 0;
  const finished = time >= duration;
  const text = useMemo(() => words.map((word) => word.text).join(" "), [words]);
  const waveform = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const level = samples?.length ? samples[Math.floor((i * samples.length) / 60)] : 0.55;
        const height = Math.min(16, Math.max(1.25, level * 16));
        return `M${2 + 4 * i} ${19 - height}v${height * 2}`;
      }).join(" "),
    [samples],
  );

  useEffect(() => () => clearTimeout(reset.current), []);
  useEffect(() => {
    if (controlled) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectPreference = () => {
      if (media.matches) setRun(false);
    };
    respectPreference();
    media.addEventListener("change", respectPreference);
    return () => media.removeEventListener("change", respectPreference);
  }, [controlled]);

  useEffect(() => {
    if (controlled || !active || !hasWords || !root.current) return;
    let frame = 0,
      previous = 0,
      visible = false;
    function tick(now: number) {
      if (!previous) previous = now;
      cursor.current += (now - previous) / 1000;
      previous = now;
      if (cursor.current >= duration) {
        if (!loop) {
          cursor.current = duration;
          setPosition(duration);
          setRun(false);
          return;
        }
        cursor.current %= duration;
      }
      setPosition(cursor.current);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(root.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active, controlled, duration, loop, hasWords]);

  if (!Number.isFinite(duration) || duration <= 0)
    throw new RangeError("Duration must be a positive number of seconds.");
  if (!words.length) return <p className={className}>No transcript yet.</p>;

  function seek(seconds: number) {
    cursor.current = seconds;
    setPosition(seconds);
    onSeek?.(seconds);
  }

  async function copyWords() {
    clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopy("copied");
    } catch {
      if (transcript.current) window.getSelection()?.selectAllChildren(transcript.current);
      setCopy("manual");
    }
    reset.current = setTimeout(() => setCopy(undefined), 2000);
  }

  return (
    <section
      aria-label={label}
      ref={root}
      className={`w-full max-w-[325px] rounded-[21px] border border-black/10 bg-white px-4 pt-2.5 pb-4 text-neutral-900 shadow-[0_8px_18px_-12px_#20202c40] dark:border-white/15 dark:bg-[#262629] dark:text-white ${className}`}
    >
      <div className="flex min-h-9 items-center gap-2 text-[13px] font-medium">
        <AudioLines size={17} className="shrink-0 text-[#254bce] dark:text-blue-300" />
        <span className="truncate">{label}</span>
        <span
          className="ms-auto text-[11px] font-normal text-neutral-600 dark:text-neutral-300"
          role="status"
        >
          {copy === "manual" ? "Copy selection" : copy === "copied" ? "Copied" : ""}
        </span>
        <button
          type="button"
          aria-label="Copy transcript"
          title="Copy transcript"
          onClick={copyWords}
          className="-me-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-neutral-600 hover:bg-black/5 motion-safe:transition-transform motion-safe:active:scale-[.96] dark:text-neutral-300 dark:hover:bg-white/10"
        >
          {copy === "copied" ? <Check size={15} /> : <Copy size={15} />}
        </button>
      </div>
      <p
        ref={transcript}
        className="my-2.5 text-[18px] leading-[1.48] tracking-[-.029em] text-pretty [--word-highlight:#ffe475] [overflow-wrap:anywhere]"
      >
        {words.map((word, i) => (
          <span key={i}>
            <span
              className={`rounded-[4px] box-decoration-clone motion-safe:transition-colors motion-safe:duration-150 ${i === index && !finished ? "bg-(--word-highlight) text-neutral-950 shadow-[0_0_0_2px_var(--word-highlight)]" : i > index ? "text-[#707076] dark:text-[#b9b9c1]" : ""}`}
            >
              {word.text}
            </span>
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </p>
      <div className="flex items-center gap-3 pt-1" dir="ltr">
        <button
          type="button"
          aria-label={
            finished ? "Replay transcript" : active ? "Pause transcript" : "Play transcript"
          }
          onClick={() => {
            if (finished) seek(0);
            const next = finished || !active;
            setRun(next);
            onPlayingChange?.(next);
          }}
          className="grid size-[41px] shrink-0 place-items-center rounded-full bg-[#19191c] text-white motion-safe:transition-transform motion-safe:active:scale-[.96] dark:bg-white dark:text-neutral-900"
        >
          {finished ? (
            <RotateCcw size={17} />
          ) : active ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
        </button>
        <div className="relative min-w-0 flex-1 rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4">
          <svg
            viewBox="0 0 240 38"
            preserveAspectRatio="none"
            className="h-9 w-full"
            aria-hidden="true"
          >
            <g stroke="currentColor" strokeWidth="2.65" strokeLinecap="round">
              <path d={waveform} className="text-[#c4ccdf] dark:text-[#666979]" />
              <path
                d={waveform}
                style={{ clipPath: `inset(0 ${100 - (100 * time) / duration}% 0 0)` }}
                className="text-[#294edd] dark:text-[#94acff]"
              />
            </g>
          </svg>
          <span
            aria-hidden="true"
            style={{ left: (time / duration) * 100 + "%" }}
            className="absolute top-0 h-9 w-[1.5px] -translate-x-1/2 rounded-full bg-neutral-950 dark:bg-white"
          />
          <div
            aria-hidden="true"
            className="mt-0.5 flex justify-between font-mono text-[10px] tracking-normal text-neutral-600 dark:text-neutral-300"
          >
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>
          <input
            type="range"
            aria-label="Transcript position"
            min={0}
            max={duration}
            step={0.01}
            aria-valuetext={`${clock(time)} of ${clock(duration)}. ${words[index]?.text ?? ""}`}
            value={time}
            onChange={(event) => seek(Number(event.target.value))}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                seek(
                  event.key === "ArrowLeft"
                    ? (words[index - 1]?.start ?? 0)
                    : (words[index + 1]?.start ?? duration),
                );
              }
            }}
            className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:w-0 [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:appearance-none"
          />
        </div>
      </div>
    </section>
  );
}
