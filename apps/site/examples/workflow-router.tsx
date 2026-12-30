"use client";

import { Bug, Inbox, Lightbulb } from "lucide-react";
import { WorkflowRouter } from "@ordinary/registry/workflow-router";

export function Preview({
  feedback,
  title,
  delay,
  showResult,
}: {
  feedback: boolean;
  title: string;
  delay: number;
  showResult: boolean;
}) {
  const inputs = feedback
    ? [
        { id: "color", label: "Dark mode", text: "Could you add a dark theme?" },
        { id: "save", label: "Save error", text: "The save button is broken." },
      ]
    : [
        { id: "status", label: "Order status", text: "When will my order arrive?" },
        { id: "charge", label: "Double charge", text: "I was charged twice." },
      ];
  return (
    <WorkflowRouter
      title={title.trim() || "Inbox triage"}
      source={feedback ? <Inbox size={21} /> : undefined}
      inputs={inputs}
      branches={
        feedback
          ? [
              { id: "standard", label: "Ideas", icon: <Lightbulb size={16} /> },
              { id: "priority", label: "Bugs", icon: <Bug size={16} /> },
            ]
          : [
              { id: "standard", label: "Reply" },
              { id: "priority", label: "Review" },
            ]
      }
      initialResult={showResult ? { input: inputs[0].id, branch: "standard" } : undefined}
      onRoute={async (id, signal) => {
        const message = inputs.find((item) => item.id === id)!;
        // A local rule stands in for the classifier. No message leaves the page.
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, delay);
          signal.addEventListener(
            "abort",
            () => {
              clearTimeout(timer);
              reject(signal.reason);
            },
            { once: true },
          );
        });
        return /twice|broken/i.test(message.text) ? "priority" : "standard";
      }}
    />
  );
}
