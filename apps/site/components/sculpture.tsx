"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, MoveHorizontal } from "lucide-react";
import { DitherForm } from "@ordinary/registry/dither-form";

const shapes = ["knot", "bloom", "orbit"] as const;

export function useSculpture() {
  const [index, setIndex] = useState(0);
  const shape = shapes[index];
  const variant = shape[0].toUpperCase() + shape.slice(1);
  const href = index ? `/components/dither-form?variant=${variant}` : "/components/dither-form";
  const figure = (
    <figure className="sculpture">
      <div className="registration" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <Plus key={index} size={13} strokeWidth={1.25} />
        ))}
      </div>
      <DitherForm shape={shape} spacing={3.5} controls={false} className="hero-form" />
      <span className="turn-hint" aria-hidden="true">
        <MoveHorizontal size={15} /> Drag to rotate
      </span>
      <figcaption>
        <button
          type="button"
          aria-label="Previous form"
          className="icon-button"
          onClick={() => setIndex((index + shapes.length - 1) % shapes.length)}
        >
          <ChevronLeft size={16} />
        </button>
        <Link href={href} aria-live="polite">
          <span>Fig. 0{index + 1}</span> {shape} <ArrowUpRight size={13} />
        </Link>
        <button
          type="button"
          aria-label="Next form"
          className="icon-button"
          onClick={() => setIndex((index + 1) % shapes.length)}
        >
          <ChevronRight size={16} />
        </button>
      </figcaption>
    </figure>
  );
  return { figure, href };
}

export function Sculpture() {
  return useSculpture().figure;
}
