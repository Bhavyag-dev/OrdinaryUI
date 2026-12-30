"use client";

import { PromptBuilder, type PromptSlot } from "@ordinary/registry/prompt-builder";

export function Preview({ art, subject }: { art: boolean; subject: string }) {
  const focus = subject.trim() || (art ? "lake" : "designers");
  const template: (string | PromptSlot)[] = art
    ? [
        "Paint a ",
        {
          id: "subject",
          label: "Subject",
          options: Array.from(new Set([focus, "pine forest", "valley"])),
        },
        " at ",
        { id: "time", label: "Time", options: ["sunrise", "dusk", "midnight"] },
        " using ",
        { id: "medium", label: "Medium", options: ["gouache", "pencil", "pastels"] },
        ".",
      ]
    : [
        "Write a ",
        { id: "format", label: "Format", options: ["launch note", "brief", "pitch"] },
        " for ",
        {
          id: "audience",
          label: "Audience",
          options: Array.from(new Set([focus, "founders", "students"])),
        },
        " in a ",
        { id: "tone", label: "Tone", options: ["warm", "playful", "formal"] },
        " voice.",
      ];
  return <PromptBuilder template={template} />;
}
