"use client";

import { useState } from "react";
import { AgentTrace, type TraceStep } from "@ordinary/registry/agent-trace";

const addresses = ["Ada@example.com", "avi@example.com", "ada@example.com"];
const unique = Array.from(new Set(addresses.map((address) => address.trim().toLowerCase())));

export function Preview({
  complete,
  research,
  title,
  retry,
}: {
  complete: boolean;
  research: boolean;
  title: string;
  retry: boolean;
}) {
  const [recipients, setRecipients] = useState(complete ? unique : addresses);
  const duplicates =
    recipients.length - new Set(recipients.map((address) => address.trim().toLowerCase())).size;
  const [reference, setReference] = useState(complete ? "Field notes, p. 3" : "");
  const steps: TraceStep[] = research
    ? [
        {
          id: "read",
          label: "Read two sources",
          status: "complete",
          detail: "Field notes, p. 3 and the trip log, p. 8.",
        },
        {
          id: "draft",
          label: "Draft the answer",
          status: "complete",
          detail: "The group took the north trail at sunrise.",
        },
        {
          id: "verify",
          label: "Verify citations",
          status: reference ? "complete" : "failed",
          detail: reference || "Missing page number. Check the source notes again.",
        },
      ]
    : [
        {
          id: "open",
          label: "Read contacts.csv",
          status: "complete",
          detail: "Found " + addresses.length + " rows with an email column.",
        },
        {
          id: "validate",
          label: "Check addresses",
          status: "complete",
          detail: "Every row has a value in the email column.",
        },
        {
          id: "prepare",
          label: "Prepare recipients",
          status: duplicates ? "failed" : "complete",
          detail: duplicates
            ? retry
              ? "Duplicate address. Retry to merge matches."
              : "Duplicate address."
            : recipients.join("\n"),
        },
      ];
  return (
    <AgentTrace
      title={title || "Agent run"}
      steps={steps}
      onRetry={
        retry
          ? async () => {
              await new Promise((resolve) => setTimeout(resolve, 650));
              if (research) setReference("Field notes, p. 3");
              else setRecipients(unique);
            }
          : undefined
      }
    />
  );
}
