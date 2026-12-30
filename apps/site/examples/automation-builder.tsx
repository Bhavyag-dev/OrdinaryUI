"use client";

import { useRef } from "react";
import { AutomationBuilder, type AutomationStep } from "@ordinary/registry/automation-builder";

export function Preview({
  trigger,
  action,
  destination,
  delay,
  failOnce,
}: {
  trigger: string;
  action: string;
  destination: string;
  delay: number;
  failOnce: boolean;
}) {
  const shouldFail = useRef(failOnce);
  // Stand in for a round trip to an API. All data stays in this example.
  async function wait(signal: AbortSignal) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    signal.throwIfAborted();
  }

  const triggers = [
    { label: "Email", preview: "Mira will review the landing page by Thursday." },
    { label: "Form", preview: "Arun will export the demo clips by Monday." },
  ].map(({ label, preview }) => ({
    id: label,
    label,
    preview,
    async run(signal: AbortSignal) {
      await wait(signal);
      return preview;
    },
  }));

  const actions: AutomationStep[] = ["Task", "Owner", "Due date"].map((label) => ({
    id: label,
    label,
    async run(input, signal) {
      await wait(signal);
      const [, owner, task, date] = /^(.+) will (.+) by (.+)\.$/.exec(input)!;
      if (label === "Owner") return owner;
      if (label === "Due date") return date;
      return task[0].toUpperCase() + task.slice(1) + " · " + owner + ", " + date;
    },
  }));

  const destinations: AutomationStep[] = ["Notes", "JSON"].map((label) => ({
    id: label,
    label,
    async run(result, signal) {
      await wait(signal);
      if (shouldFail.current) {
        shouldFail.current = false;
        throw new Error("Simulated save failure");
      }
      return label === "Notes" ? "• " + result : JSON.stringify({ result });
    },
  }));

  return (
    <AutomationBuilder
      triggers={triggers}
      actions={actions}
      destinations={destinations}
      defaultValue={{ trigger, action, destination }}
    />
  );
}
