"use client";

import { ContextChat, type ChatSource } from "@ordinary/registry/context-chat";

const notes = {
  launch: {
    label: "Launch notes",
    summary: "The public beta opens Friday at 10 AM. Invites go out in two batches.",
    owner: "Nina handles invites. Jules is on support for the first two hours.",
    blocker: "The welcome email still needs a mobile check before Thursday.",
    question: "When do we launch?",
  },
  design: {
    label: "Design review",
    summary: "Keep the new sidebar. Test the smaller toolbar on Tuesday.",
    owner: "Dev is testing the toolbar. Inez will update the prototype.",
    blocker: "Two of the toolbar icons need clearer labels.",
    question: "What did we decide?",
  },
};

export function Preview({
  design,
  empty,
  stream,
  placeholder,
}: {
  design: boolean;
  empty: boolean;
  stream: boolean;
  placeholder: string;
}) {
  const order = design ? (["design", "launch"] as const) : (["launch", "design"] as const);
  const sources: ChatSource[] = order.map((id) => {
    const note = notes[id];
    return {
      id,
      label: note.label,
      suggestions: ["Who owns it?", "Any blockers?"],
      initialMessages: empty
        ? []
        : [
            { role: "user", text: note.question },
            { role: "assistant", text: note.summary },
          ],
    };
  });

  return (
    <ContextChat
      sources={sources}
      placeholder={placeholder.trim() || undefined}
      onAsk={async function* ({ source, messages, signal }) {
        // Local note lookup. Replace this generator with your own response stream.
        const note = source === "launch" ? notes.launch : notes.design;
        const query = messages.at(-1)!.text;
        const answer = /who|own|responsible|lead|person|team/i.test(query)
          ? note.owner
          : /block|risk|left|pending|missing|problem/i.test(query)
            ? note.blocker
            : /when|what|date|time|summar|recap|decision|next|launch|review|plan|beta|invites/i.test(
                  query,
                )
              ? note.summary
              : "I can only look up the summary, owners and blockers in these notes.";
        await new Promise((resolve) => setTimeout(resolve, 320));
        for (const chunk of stream ? (answer.match(/\S+\s*/g) ?? []) : [answer]) {
          if (signal.aborted) return;
          yield chunk;
          if (stream) await new Promise((resolve) => setTimeout(resolve, 74));
        }
      }}
    />
  );
}
