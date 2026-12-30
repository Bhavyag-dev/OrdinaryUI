"use client";

import { PromptBlend } from "@ordinary/registry/prompt-blend";

/** @param {{ left: string, right: string, weight: number }} props */
export function Preview({ left, right, weight }) {
  return (
    <PromptBlend
      left={left.trim() || "Style A"}
      right={right.trim() || "Style B"}
      defaultValue={weight}
    />
  );
}
