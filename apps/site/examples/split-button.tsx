"use client";

import { FileCode2, FileText, Braces } from "lucide-react";
import { SplitButton } from "@ordinary/registry/split-button";

const options = [
  { id: "txt", label: "Save text", icon: <FileText size={16} /> },
  { id: "md", label: "Markdown", icon: <FileCode2 size={16} /> },
  { id: "json", label: "Save JSON", icon: <Braces size={16} /> },
];

export function Preview({
  format,
  disabled,
  title,
}: {
  format: string;
  disabled: boolean;
  title: string;
}) {
  const note = "Collect the sketches and choose a cover.";
  function save(id: string) {
    const content =
      id === "json"
        ? JSON.stringify({ title, note }, null, 2)
        : id === "md"
          ? "# " + title + "\n\n" + note
          : title + "\n" + note;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    link.download = "field-notes." + id;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <SplitButton actions={options} defaultId={format} onAction={save} disabled={disabled} />;
}
