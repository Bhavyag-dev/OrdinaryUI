"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight } from "lucide-react";

/** @param {number} n */
const clamp = (n) => (Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50);

/**
 * @typedef {object} PromptBlendProps
 * @property {string} [left]
 * @property {string} [right]
 * @property {number} [value] Controlled percentage of the first style.
 * @property {number} [defaultValue]
 * @property {(left: number, right: number) => void} [onChange]
 * @property {string} [className]
 */

/** @param {PromptBlendProps} props */
export function PromptBlend({
  left = "Precise",
  right = "Playful",
  value,
  defaultValue = 65,
  onChange,
  className = "",
}) {
  const [local, setLocal] = useState(defaultValue);
  const mix = clamp(value ?? local);
  /** @type {import("react").RefObject<SVGSVGElement | null>} */
  const chart = useRef(null);

  /** @param {number} next */
  function change(next) {
    if (value === undefined) setLocal(next);
    onChange?.(next, 100 - next);
  }

  useEffect(() => {
    const node = chart.current;
    if (!node?.animate || !window.IntersectionObserver) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    /** @type {Animation | undefined} */
    let sweep;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!media.matches)
        sweep = node.animate(
          [
            { transform: "scaleY(.2)", opacity: 0.3 },
            { transform: "scaleY(1)", opacity: 1 },
          ],
          { duration: 950, easing: "cubic-bezier(.2,0,0,1)" },
        );
    });
    observer.observe(node);
    const cancel = () => sweep?.cancel();
    media.addEventListener("change", cancel);
    return () => {
      cancel();
      observer.disconnect();
      media.removeEventListener("change", cancel);
    };
  }, []);

  return (
    <section
      aria-label="Prompt blend"
      className={`isolate w-full max-w-[304px] rounded-[22px] bg-[#171c24] p-4 text-white shadow-[0_12px_22px_-14px_#10182866] ring-1 ring-white/10 [--weight-left:#80b0ed] [--weight-right:#bec9d7] ${className}`}
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[13px] font-medium [overflow-wrap:anywhere]">
        <div className="text-(color:--weight-left)">
          {left}
          <span className="mt-0.5 block text-[27px] leading-tight tracking-[-.055em] text-white tabular-nums">
            {mix}
            <span className="text-lg">%</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => change(100 - mix)}
          aria-label="Swap weights"
          title="Swap weights"
          className="grid size-9 place-items-center rounded-full bg-white/10 outline-offset-2 hover:bg-white/20 focus-visible:outline-white motion-safe:transition-transform motion-safe:active:scale-[.96]"
        >
          <ArrowLeftRight size={16} />
        </button>
        <div className="text-right text-(color:--weight-right)">
          {right}
          <span className="mt-0.5 block text-[27px] leading-tight tracking-[-.055em] text-white tabular-nums">
            {100 - mix}
            <span className="text-lg">%</span>
          </span>
        </div>
      </div>
      <div
        className="relative mt-2 rounded-lg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[6px] has-[:focus-visible]:outline-white"
        dir="ltr"
      >
        <svg
          aria-hidden="true"
          ref={chart}
          className="h-[83px] w-full overflow-visible"
          viewBox="0 0 280 84"
          preserveAspectRatio="none"
        >
          {[0, 1].map((side) => {
            const power = (side ? 100 - mix : mix) / 100;
            return (
              <g
                key={side}
                stroke={side ? "var(--weight-right)" : "var(--weight-left)"}
                fill="none"
                transform={side ? "translate(280 0) scale(-1 1)" : undefined}
              >
                {Array.from({ length: 24 }, (_, i) => {
                  const t = i / 23;
                  const height = 16 + power * 43;
                  return (
                    <path
                      key={i}
                      strokeWidth={i === 0 ? 1.4 : 0.85}
                      opacity={1 - 0.72 * t}
                      d={`M0 ${52 - t * 22} C${24 + t * 25} ${75 - height * 1.64 + t * 70} ${50 + power * 65} ${64 - height * 1.76 + t * 45} ${90 + power * 60} ${28 + t * 21} S${210 - t * 20} ${83 - height * 0.18 - t * 63} 280 ${42 + t * 11}`}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div aria-hidden="true" className="mx-2 flex h-5 items-center justify-between">
          {Array.from({ length: 41 }, (_, i) => (
            <span
              key={i}
              className={i % 5 === 0 ? "h-2.5 w-px bg-white/55" : "h-1 w-px bg-white/25"}
            />
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 inset-x-2">
          <div className="absolute inset-y-1 w-px bg-white" style={{ left: mix + "%" }}>
            <span className="absolute bottom-0 left-1/2 h-4 w-2.5 -translate-x-1/2 rounded-[4px] bg-white shadow-sm" />
          </div>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={mix}
          aria-label={left + " weight"}
          aria-valuetext={`${left} ${mix}%, ${right} ${100 - mix}%`}
          onChange={(event) => change(Number(event.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
    </section>
  );
}
