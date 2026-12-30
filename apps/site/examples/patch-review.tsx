"use client";

import { PatchReview } from "@ordinary/registry/patch-review";

const code = [
  "export const settings = {\n  ",
  { id: "delay", before: "timeout: 3000,", after: "timeout: 8000," },
  "\n  ",
  { id: "retry", before: "retries: 1,", after: "retries: 3," },
  "\n  ",
  { id: "debug", before: "debug: true,", after: "debug: false," },
  "\n};\n",
];
const copy = [
  "Release notes\n\n",
  { id: "mode", before: "There is now a dark mode.", after: "Switch themes from the toolbar." },
  "\n",
  { id: "export", before: "We have added exports.", after: "Save each drawing as an SVG." },
  "\n",
];

export function Preview({ prose, filename }: { prose: boolean; filename: string }) {
  return <PatchReview filename={filename || "Changes"} parts={prose ? copy : code} />;
}
