"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Mountain } from "lucide-react";
import { backgrounds, itemHref } from "@ordinary/registry/catalog";

const artwork = backgrounds.find(({ slug }) => slug === "cloud-range")!;
const inks = ["Cobalt", "Pine", "Cherry", "Graphite"] as const;

function Flock() {
  return (
    <svg className="flock" viewBox="0 0 208 102" aria-hidden="true">
      <defs>
        <path id="swift" d="M0 1Q7 0 11.6 5.4Q15.6.7 24 0Q16.4 2.3 12 9Q6.6 2.8 0 1Z" />
      </defs>
      <g fill="currentColor">
        <use href="#swift" transform="translate(5 58) rotate(12) scale(.56)" />
        <use href="#swift" transform="translate(49 35) rotate(-13) scale(.9)" />
        <use href="#swift" transform="translate(88 66) rotate(-4) scale(.69)" />
        <use href="#swift" transform="translate(117 17) rotate(13) scale(.54)" />
        <use href="#swift" transform="translate(169 42) rotate(-12) scale(.42)" />
      </g>
    </svg>
  );
}

export function Landscape({ children }: { children: React.ReactNode }) {
  const [ink, setInk] = useState<(typeof inks)[number]>("Cobalt");

  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section className="landscape" data-ink={ink} aria-labelledby="intro-title">
      <div className="print-scene" aria-hidden="true">
        <div className="print-sun" />
        <Flock />
        {!imageFailed && (
          <div className="print-mountains">
            <Image
              alt=""
              src={artwork.src}
              fill
              preload
              sizes="(max-width: 680px) 780px, 100vw"
              onError={() => setImageFailed(true)}
            />
          </div>
        )}
      </div>
      <div className="wrap landing-intro">{children}</div>
      <div className="wrap landscape-controls">
        <Link href={itemHref(artwork)}>
          <Mountain size={15} /> {artwork.name} <ArrowUpRight size={13} />
        </Link>
        <div className="ink-picker" role="group" aria-label="Landscape ink">
          {inks.map((color) => (
            <button
              key={color}
              type="button"
              data-ink={color}
              aria-label={color + " ink"}
              title={color}
              aria-pressed={ink === color}
              onClick={() => setInk(color)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
