"use client";

import { ContextBudget } from "@ordinary/registry/context-budget";

const sources = [
  { id: "base", label: "System instructions", tokens: 1200, required: true },
  { id: "notes", label: "Research notes", tokens: 4100 },
  { id: "docs", label: "Documentation", tokens: 3200 },
];

export function Preview({ limit, pinned }: { limit: number; pinned: boolean }) {
  const items = sources.map((item, i) => (i === 0 ? { ...item, required: pinned } : item));
  return <ContextBudget sources={items} limit={limit} />;
}
