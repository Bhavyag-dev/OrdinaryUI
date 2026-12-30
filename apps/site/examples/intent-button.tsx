"use client";

import { useState } from "react";
import { Archive, FileText } from "lucide-react";
import { IntentButton } from "@ordinary/registry/intent-button";

export function Preview({
  confirm,
  undo,
  title,
}: {
  confirm: boolean;
  undo: boolean;
  title: string;
}) {
  const [archived, setArchived] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
        {archived ? <Archive size={16} /> : <FileText size={16} />}
        {title || "Draft"} · {archived ? "Archive" : "Drafts"}
      </div>
      <IntentButton
        icon={<Archive size={16} />}
        label="Archive"
        confirm={confirm}
        successLabel="Archived"
        onCommit={() => setArchived(true)}
        onUndo={undo ? () => setArchived(false) : undefined}
      />
    </div>
  );
}
