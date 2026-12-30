"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronsLeftRight } from "lucide-react";

/** @typedef {{ src: string, alt: string, label: string }} ComparisonImage */

/**
 * @typedef {object} ImageCompareProps
 * @property {ComparisonImage} before
 * @property {ComparisonImage} after
 * @property {number} [defaultPosition] Initial percentage shown on the left.
 * @property {(position: number) => void} [onChange]
 * @property {boolean} [reveal]
 * @property {string} [className]
 */

/** @param {ImageCompareProps} props */
export function ImageCompare({
  before,
  after,
  defaultPosition = 50,
  onChange,
  reveal = false,
  className = "",
}) {
  const [position, setPosition] = useState(() =>
    Math.round(Math.min(100, Math.max(0, defaultPosition))),
  );
  const [failed, setFailed] = useState("");
  /** @type {import("react").RefObject<HTMLInputElement | null>} */
  const slider = useRef(null);
  const stop = useRef(() => {});

  useEffect(() => {
    const input = slider.current;
    if (!input || !reveal || !window.IntersectionObserver) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const start = Number(input.value);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.35) {
          if (frame) finish();
          return;
        }
        const origin = performance.now();
        /** @param {number} now */
        const tick = (now) => {
          const t = Math.min(1, Math.max(0, (now - origin) / 3100));
          // Return to the initial split with zero speed at both ends.
          const displacement = Math.sin(t * 2 * Math.PI) * Math.sin(t * Math.PI);
          setPosition(
            Math.round(start + displacement * (displacement > 0 ? 100 - start : start) * 0.68),
          );
          if (t < 1) frame = requestAnimationFrame(tick);
          else stop.current();
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.35 },
    );
    stop.current = () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      media.removeEventListener("change", finish);
    };
    observer.observe(input);
    const finish = () => {
      stop.current();
      setPosition(start);
    };
    media.addEventListener("change", finish);
    return stop.current;
  }, [reveal]);

  const missing = failed && [before.src, after.src].includes(failed);
  return (
    <figure className={`w-full max-w-[520px] ${className}`}>
      {missing ? (
        <p role="alert" className="p-3 text-sm">
          Couldn’t load both images. Check the image URLs.
        </p>
      ) : (
        <div
          dir="ltr"
          className="relative isolate aspect-[1.62] overflow-hidden rounded-[16px] bg-[#222535] shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4"
        >
          {[after, before].map((image, i) => (
            <picture
              key={i}
              className="absolute inset-0"
              style={{ clipPath: i ? `inset(0 ${100 - position}% 0 0)` : undefined }}
            >
              <img
                src={image.src}
                alt={image.alt}
                loading="lazy"
                draggable={false}
                onError={() => setFailed(image.src)}
                className="size-full object-cover object-[66%_center]"
              />
            </picture>
          ))}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"
          />
          <div
            aria-hidden="true"
            style={{ left: `clamp(1px, ${position}%, 100% - 1px)` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_#0004]"
          ></div>
          <span
            aria-hidden="true"
            style={{ left: `clamp(17px, ${position}%, 100% - 17px)` }}
            className="pointer-events-none absolute top-1/2 grid size-8 -translate-1/2 place-items-center rounded-full bg-white text-neutral-900 shadow-md"
          >
            <ChevronsLeftRight size={17} />
          </span>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-2.5 flex justify-between gap-3 text-xs font-medium text-white"
          >
            <span className="truncate">{before.label}</span>
            <span className="truncate">{after.label}</span>
          </div>
          <input
            ref={slider}
            type="range"
            min={0}
            max={100}
            value={position}
            aria-label="Compare images"
            aria-valuetext={`${before.label} ${position}%, ${after.label} ${100 - position}%`}
            className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:w-0 [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:appearance-none"
            onFocus={() => stop.current()}
            onPointerDown={() => stop.current()}
            onChange={(event) => {
              stop.current();
              const next = Number(event.target.value);
              setPosition(next);
              onChange?.(next);
            }}
          />
        </div>
      )}
    </figure>
  );
}
