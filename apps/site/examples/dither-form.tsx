"use client";

import { DitherForm } from "@ordinary/registry/dither-form";

export function Preview({
  shape,
  spacing,
  controls,
  autoRotate,
}: {
  shape: "knot" | "bloom" | "orbit";
  spacing: number;
  controls: boolean;
  autoRotate: boolean;
}) {
  return (
    <DitherForm
      shape={shape}
      spacing={spacing}
      controls={controls}
      autoRotate={autoRotate}
      className="max-w-[350px]"
    />
  );
}
