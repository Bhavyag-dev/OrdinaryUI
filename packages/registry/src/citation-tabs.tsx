"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen } from "lucide-react";

export interface Citation {
  id: string;
  source: string;
  excerpt: string;
  location?: string;
  href?: string;
}
export interface CitationTabsProps {
  citations: readonly Citation[];
  defaultId?: string;
  onSelect?: (citation: Citation) => void;
  className?: string;
}

const paper = ["#ecf786", "#ffb5c6", "#bfb4ff", "#98e8d5"];

export function CitationTabs({
  citations,
  defaultId,
  onSelect,
  className = "",
}: CitationTabsProps) {
  const [id, setId] = useState(defaultId);
  const selected = Math.max(
    0,
    citations.findIndex((c) => c.id === id),
  );
  const current = citations[selected];
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = sheet.current;
    if (!node || !node.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const arrival = node.animate(
      [{ transform: "translateY(6px)" }, { transform: "translateY(0)" }],
      { duration: 250, easing: "cubic-bezier(.2,0,0,1)" },
    );
    return () => arrival.cancel();
  }, [current?.id]);

  if (!current) return <p className={className}>No sources cited.</p>;
  const color = paper[selected % paper.length];
  return (
    <section
      aria-label="Citations"
      className={`isolate w-full max-w-[294px] text-[#24221c] ${className}`}
    >
      <div role="group" aria-label="Choose a source" className="flex flex-wrap gap-x-0.5 gap-y-1">
        {citations.map((citation, index) => {
          const active = index === selected;
          const number = String(index + 1).padStart(2, "0");
          return (
            <button
              type="button"
              key={citation.id}
              aria-label={`Source ${number}, ${citation.source}`}
              aria-pressed={active}
              className={`relative flex h-11 min-w-10 flex-1 items-center justify-center gap-2 rounded-t-[13px] pb-2.5 font-mono text-[12px] font-semibold outline-offset-[-4px] focus-visible:z-10 focus-visible:outline-black motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.2,0,0,1)] ${active ? "translate-y-0" : "translate-y-[6px] hover:translate-y-[3px]"}`}
              style={{
                backgroundColor: paper[index % paper.length],
              }}
              onClick={() => {
                if (!active) {
                  setId(citation.id);
                  onSelect?.(citation);
                }
              }}
            >
              <span>{number}</span>
              {active && <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
            </button>
          );
        })}
      </div>
      <div
        className="relative -mt-2.5 rounded-b-[18px] p-1.5 shadow-[0_8px_16px_-10px_#15131740] motion-safe:transition-colors"
        style={{ backgroundColor: color }}
      >
        <div className="rounded-[13px] bg-[#fffef8] px-4 py-3.5">
          <div ref={sheet} aria-live="polite" aria-atomic="true">
            <div className="flex items-center gap-2 text-[12px] font-semibold">
              <BookOpen aria-hidden="true" size={15} />
              {current.href ? (
                <a
                  href={current.href}
                  className="flex min-w-0 items-center gap-1 [overflow-wrap:anywhere] underline decoration-black/35 underline-offset-3 focus-visible:outline-black"
                >
                  {current.source} <ArrowUpRight size={13} className="shrink-0" />
                </a>
              ) : (
                <span className="[overflow-wrap:anywhere]">{current.source}</span>
              )}
            </div>
            <blockquote className="mt-3 min-h-[3.9em] font-serif text-[18px] leading-[1.3] tracking-[-.018em] text-pretty [overflow-wrap:anywhere]">
              “{current.excerpt}”
            </blockquote>
            {current.location && (
              <p className="mt-2 font-mono text-[11px] text-[#65625a] [overflow-wrap:anywhere]">
                {current.location}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
