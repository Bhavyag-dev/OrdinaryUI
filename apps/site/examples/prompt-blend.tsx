"use client";

import { PromptBlend } from "@ordinary/registry/prompt-blend";

export function Preview({ left, right, weight }: { left: string; right: string; weight: number }) {
  return (
    <PromptBlend
      left={left.trim() || "Style A"}
      right={right.trim() || "Style B"}
      defaultValue={weight}
    />
  );
}
