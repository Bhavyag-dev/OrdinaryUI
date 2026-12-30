import type { Slug } from "./catalog.ts";

type Guide = {
  usage: string;
  keyboard: string;
  note: string;
  props: [name: string, type: string, description: string][];
};

export const guides: Record<Slug, Guide> = {
  "automation-builder": {
    usage: `"use client";

import { AutomationBuilder } from "@/components/ui/automation-builder";

export function FollowUp() {
  const email = "Mira will send the revised proposal by Friday.";
  return (
    <AutomationBuilder
      title="Inbox follow-up"
      triggers={[{ id: "mail", label: "Email", preview: email, run: () => email }]}
      actions={[
        { id: "task", label: "Task", run: (s) => s.split(" will ")[1].split(" by ")[0] },
        { id: "owner", label: "Owner", run: (s) => s.split(" will ")[0] },
        { id: "date", label: "Due date", run: (s) => s.split(" by ")[1].slice(0, -1) },
        { id: "source", label: "Source", run: () => "Inbox" },
      ]}
      combiners={[{
        id: "brief", label: "Brief",
        run: (items) => items.map(({ text }) => text).join(" · "),
      }]}
      destinations={[{ id: "notes", label: "Notes", run: (brief) => brief }]}
      defaultValue={{ action: "task", branches: ["owner", "date"] }}
    />
  );
}`,
    note: "Select Test run, then open Run log to see what each step returned. Add step runs another action on the same input. Select an action to replace, reorder or remove it. The six examples use local data. Try Retry to repeat a failed save with the earlier results.",
    keyboard:
      "Tab to a step and press Enter or Space to open its menu. Use the arrow keys to navigate, Enter to select and Escape to close. Fixed steps have no menu. During a test, use Stop to cancel the run.",
    props: [
      ["title", "string", "Workflow name shown in the toolbar. Defaults to Workflow."],
      [
        "triggers",
        "readonly AutomationTrigger[]",
        "Provide at least one trigger. Each has an id, label, optional preview and run(signal) that returns text or a promise of text. All steps accept an optional icon and detail line.",
      ],
      [
        "actions",
        "readonly AutomationStep[]",
        "Give each action a unique id, label and run(input, signal). Selected actions run in parallel on the same trigger text. A retry keeps successful results.",
      ],
      [
        "combiners",
        "readonly AutomationCombiner[]",
        "Optional merge functions. Each run(results, signal) receives the id, label and text of each action in display order. The default joins the results with line breaks. A single action skips this step.",
      ],
      [
        "destinations",
        "readonly AutomationStep[]",
        "The last run(input, signal) receives the merged text or the single action’s output. Return a summary for the log. Pass the signal to fetch to support cancellation.",
      ],
      [
        "defaultValue",
        "Partial<AutomationRecipe>",
        "Initial trigger, action, combine and destination IDs default to the first choice. Use branches for additional action IDs, in order.",
      ],
      [
        "onChange",
        "(recipe: AutomationRecipe) => void",
        "Receives the chosen IDs after an edit, undo or redo. A single action omits branches and combine.",
      ],
    ],
  },
  "agent-schedule": {
    usage: `"use client";

import { useState } from "react";
import { AgentSchedule, type AgentPlan } from "@/components/ui/agent-schedule";

export function DigestSchedule() {
  const [plan, setPlan] = useState<AgentPlan>({
    enabled: true,
    days: [5],
    minute: 20 * 60,
  });

  return <AgentSchedule title="Weekly digest" value={plan} onChange={setPlan} />;
}`,
    note: "Drag the time scale or toggle a day to update the five-field cron expression. Times use UTC. This control edits a schedule locally. Pass the expression to your own scheduler to run a task. When the schedule is paused or no days are selected, agentCron(plan) returns null.",
    keyboard:
      "Use the arrow keys on the scale to move in 15-minute steps. Home selects midnight and End selects 23:45. Press Space on a day or the schedule switch to toggle it. If clipboard access fails, copy the selected expression manually.",
    props: [
      ["title", "string", "Task name. Defaults to Morning brief."],
      [
        "defaultValue",
        "AgentPlan",
        "Initial enabled state, days and minute after midnight UTC. Sunday is 0 and Saturday is 6. Defaults to weekdays at 08:30.",
      ],
      [
        "value",
        "AgentPlan",
        "Controlled schedule. The minute rounds to the nearest quarter hour between 00:00 and 23:45.",
      ],
      [
        "onChange",
        "(plan: AgentPlan, cron: string | null) => void",
        "Receives the new schedule and the UTC cron expression, or null when the task should not run.",
      ],
    ],
  },
  "context-chat": {
    usage: `"use client";

import { ContextChat } from "@/components/ui/context-chat";

export function ProjectChat() {
  return (
    <ContextChat
      sources={[
        { id: "launch", label: "Launch notes", suggestions: ["When do we launch?"] },
        { id: "design", label: "Design review", suggestions: ["What changed?"] },
      ]}
      onAsk={async ({ source, messages, signal }) => {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source, messages }),
          signal,
        });
        if (!response.ok) throw new Error("Request failed");
        return response.text();
      }}
    />
  );
}`,
    note: "Try a suggested question or ask about a date, owner or blocker. This demo looks up sample notes locally. The usage snippet expects your own /api/ask endpoint returning plain text. To stream, return an async iterable of text chunks from onAsk. Each source keeps its messages and draft while mounted.",
    keyboard:
      "Choose a source with the native select. Enter sends a message and Shift+Enter inserts a line break. Escape in the composer stops a response. Tab to Retry after a stop or failure. Use Show previous messages to revisit earlier exchanges. Reduced motion presents the complete answer at once.",
    props: [
      [
        "sources",
        "readonly ChatSource[]",
        "Each source needs a unique id and label. Include optional suggestions and initialMessages with a user or assistant role and text.",
      ],
      [
        "onAsk",
        "(request: ChatRequest) => Answer | Promise<Answer>",
        "Receives the source ID, message history and abort signal. Return plain text or an async iterable of text chunks. Switching sources, clearing or stopping cancels the request.",
      ],
      ["placeholder", "string", "Hint shown in the empty composer."],
    ],
  },
  "workflow-router": {
    usage: `"use client";

import { WorkflowRouter } from "@/components/ui/workflow-router";

export function Triage() {
  return (
    <WorkflowRouter
      title="Inbox triage"
      inputs={[{ id: "order", label: "Order status" }, { id: "billing", label: "Billing" }]}
      branches={[{ id: "draft", label: "Reply" }, { id: "review", label: "Review" }]}
      onRoute={(id) => id === "billing" ? "review" : "draft"}
    />
  );
}`,
    note: "Try Double charge, then Order status. The example uses a local rule and a short delay. For a real workflow, return the destination ID from your classifier in onRoute. Pass its signal to your request to support cancellation.",
    keyboard:
      "Tab to an input and press Enter or Space to run it. Press the same button again to stop, or choose a different input to replace the run. The status announces the result, including when motion is reduced.",
    props: [
      ["title", "string", "Heading and accessible name. Defaults to Workflow."],
      ["source", "ReactNode", "A decorative trigger icon. Defaults to an envelope."],
      [
        "inputs",
        "readonly { id: string, label: string }[]",
        "One button per input. Use unique IDs and short labels.",
      ],
      [
        "branches",
        "readonly [Branch, Branch]",
        "Two destinations with unique IDs, labels and optional icons.",
      ],
      [
        "onRoute",
        "(input: string, signal: AbortSignal) => string | Promise<string>",
        "Return a branch ID. A rejection or unknown ID lets the user try again. Stale results are ignored.",
      ],
      [
        "initialResult",
        "{ input: string, branch: string }",
        "Display a previous result on mount without calling onRoute.",
      ],
    ],
  },
  "prompt-builder": {
    usage: `import { PromptBuilder } from "@/components/ui/prompt-builder";

export function Brief() {
  return <PromptBuilder template={[
    "Describe this feature in ",
    { id: "size", label: "Length", options: ["one line", "two paragraphs"] },
    " for new customers."
  ]} />;
}`,
    keyboard:
      "Use Tab to reach each native list. Arrow keys change the choice. The shuffle and copy actions work with Enter or Space. If clipboard access fails, the full prompt appears selected for manual copying.",
    note: "Choose the highlighted words or shuffle all of them at once. Copy prompt gives you a plain sentence to paste into a model. The choices stay in your browser.",
    props: [
      [
        "template",
        "readonly (string | PromptSlot)[]",
        "Pass text with spaces and punctuation interspersed with slots. Each slot has a unique id, label, options and optional initial value.",
      ],
      [
        "onChange",
        "(prompt: string, values: Record<string, string>) => void",
        "Receives the assembled prompt and selected values after a change.",
      ],
    ],
  },

  "hold-button": {
    usage: `"use client";

import { HoldButton } from "@/components/ui/hold-button";

export function Publish({ publish }: { publish: () => Promise<void> }) {
  return <HoldButton action="publish" onConfirm={publish} />;
}`,
    keyboard:
      "Press Enter or Space twice to confirm without holding. Tab to Cancel or press Escape to back out. Text indicates progress even when motion is reduced.",
    note: "Hold until the button says to release. Moving off the button cancels the press. A short tap offers a second confirmation. The demo finishes locally. Supply the actual action and check permissions in your app.",
    props: [
      ["action", "string", "Short verb after Hold to. Defaults to publish."],
      [
        "duration",
        "number",
        "Hold time in milliseconds, clamped to 400–10,000. Defaults to 1,100.",
      ],
      [
        "onConfirm",
        "() => void | Promise<void>",
        "Called on release after a full hold or after a second activation. Rejection allows another attempt.",
      ],
      ["disabled", "boolean", "Prevent activation. Defaults to false."],
    ],
  },
  "split-button": {
    usage: `"use client";

import { SplitButton } from "@/components/ui/split-button";

export function Export({ save }: { save: (id: string) => void }) {
  return (
    <SplitButton actions={[
      { id: "md", label: "Markdown" },
      { id: "txt", label: "Plain text" }
    ]} onAction={save} />
  );
}`,
    keyboard:
      "Open the menu with Enter, Space or an arrow key. Move with Up and Down, Home or End. Enter selects the action. Escape closes the menu and returns focus to the arrow.",
    note: "The arrow opens a list of formats. Selecting one updates the primary button without running it. Press the primary action to download a short sample note in that format.",
    props: [
      [
        "actions",
        "readonly SplitAction[]",
        "A unique id, label and optional icon for each action.",
      ],
      ["defaultId", "string", "Starting selection. Defaults to the first action."],
      [
        "onAction",
        "(id: string) => void | Promise<void>",
        "Runs the current action and reports success or failure.",
      ],
      ["disabled", "boolean", "Disable the main button and the menu together."],
    ],
  },

  "voice-transcript": {
    usage: `import { VoiceTranscript } from "@/components/ui/voice-transcript";

export function VoiceDraft() {
  return (
    <VoiceTranscript
      duration={2}
      words={[
        { text: "Summarize", start: 0 },
        { text: "my", start: 0.7 },
        { text: "notes.", start: 1 }
      ]}
      samples={[0.3, 0.8, 0.5, 0.1, 0.3, 0.6, 0.9, 0.4]}
    />
  );
}`,
    keyboard:
      "Play, pause or replay with Space or Enter. Focus the waveform and use Left or Right to move between words. Home and End jump to the edges. The full transcript stays readable with reduced motion.",
    note: "The demo plays a silent transcript from local word timestamps. For a recorded voice message, pass your player’s currentTime and playing state. Wire onSeek and onPlayingChange to that player. The component never requests microphone access.",
    props: [
      [
        "words",
        "readonly TimedWord[]",
        "Words in reading order, with text and start time in seconds.",
      ],
      ["duration", "number", "Total length in seconds. Must be positive."],
      ["samples", "readonly number[]", "Optional amplitude envelope with values from 0 to 1."],
      ["label", "string", "Transcript heading. Defaults to Voice prompt."],
      ["autoPlay, loop", "boolean", "Start and repeat the silent timeline. Both default to false."],
      [
        "currentTime, playing",
        "number, boolean",
        "Pass both values to synchronize with a media player.",
      ],
      [
        "onSeek",
        "(seconds: number) => void",
        "Receives a requested time when scrubbing or replaying.",
      ],
      [
        "onPlayingChange",
        "(playing: boolean) => void",
        "Receives play or pause requests from the transport button.",
      ],
    ],
  },

  "prompt-blend": {
    usage: `"use client";

import { PromptBlend } from "@/components/ui/prompt-blend";

export function Tone() {
  return (
    <PromptBlend left="Direct" right="Warm" defaultValue={40}
      onChange={(direct, warm) => console.log({ direct, warm })} />
  );
}`,
    keyboard:
      "Focus the slider and use the arrow keys for one percentage point at a time. Home and End give one style the full weight. The slider announces both percentages.",
    note: "Drag across the lines to rebalance the two styles, or swap the percentages with the center button. Your app decides how the weights translate into instructions for a model.",
    props: [
      ["left, right", "string", "Names of the two directions. Defaults to Precise and Playful."],
      ["value", "number", "Controlled weight of the first style from 0 to 100."],
      ["defaultValue", "number", "Initial uncontrolled weight. Defaults to 65."],
      [
        "onChange",
        "(left: number, right: number) => void",
        "Receives both percentages in display order.",
      ],
    ],
  },
  "image-compare": {
    usage: `import { ImageCompare } from "@/components/ui/image-compare";

export function Prints() {
  return (
    <ImageCompare
      before={{ src: "/before.jpg", label: "Before", alt: "Pencil study of a lake" }}
      after={{ src: "/after.jpg", label: "After", alt: "The lake in watercolor" }}
    />
  );
}`,
    keyboard:
      "The divider is a native slider. Arrow keys move it by one percent. Home and End reveal a single image. Focusing the divider stops the introductory sweep, which also respects reduced motion.",
    note: "Drag across the whole image, or tap a point to move the divider. To reuse this example, download Cobalt Ridge and Cloud Range from Backgrounds and save both PNGs in public/backgrounds/. You can also supply your own two images.",
    props: [
      [
        "before, after",
        "ComparisonImage",
        "Each image needs a src, alt description and short visible label.",
      ],
      [
        "defaultPosition",
        "number",
        "Percentage of the frame reserved for the first image. Defaults to 50.",
      ],
      [
        "reveal",
        "boolean",
        "Demonstrate one sweep when the comparison enters view. Defaults to false.",
      ],
      [
        "onChange",
        "(position: number) => void",
        "Receives the split selected by the reader, from 0 to 100.",
      ],
    ],
  },

  "citation-tabs": {
    usage: `import { CitationTabs } from "@/components/ui/citation-tabs";

export function Sources() {
  return (
    <CitationTabs citations={[
      { id: "a", source: "Field notes", excerpt: "The pass was clear.", location: "p. 3" },
      { id: "b", source: "Trip log", excerpt: "We reached the summit at noon." },
    ]} />
  );
}`,
    keyboard:
      "Tab to a source and press Space or Enter to choose it. The selected tab has a dot and announces the new passage. A linked source title is a separate keyboard stop.",
    note: "Each numbered tab reveals a passage with its original source and location. The Guides example links to the two mountain prints. Supply your own trusted URLs for linked references in another project.",
    props: [
      [
        "citations",
        "readonly Citation[]",
        "Give each passage a unique id, source and excerpt. Include a location or href when available.",
      ],
      [
        "defaultId",
        "string",
        "Initially selected passage. Falls back to the first available source.",
      ],
      [
        "onSelect",
        "(citation: Citation) => void",
        "Receives the new source when the reader switches tabs.",
      ],
    ],
  },

  "mechanical-dial": {
    usage: `import { MechanicalDial } from "@/components/ui/mechanical-dial";

export function Volume() {
  return <MechanicalDial label="Volume" defaultValue={65} unit="%" />;
}`,
    keyboard:
      "Focus the dial and use arrow keys for a single step. Home and End jump to either limit. The minus and plus buttons work without dragging.",
    note: "Drag up or right to increase the value, hold Shift for finer control, or tap a tick. The preview changes a sample value and leaves system audio alone.",
    props: [
      ["label", "string", "Visible and accessible control name. Defaults to Volume."],
      ["value", "number", "Current controlled value."],
      ["defaultValue", "number", "Initial uncontrolled value. Defaults to 65."],
      ["onValueChange", "(value: number) => void", "Receives the snapped value."],
      [
        "min, max",
        "number",
        "Range endpoints, initially 0 and 100. The maximum must exceed the minimum.",
      ],
      ["step", "number", "Positive increment. Defaults to 1. Steps start at min."],
      ["unit", "string", "Suffix for the value. Defaults to %."],
      ["disabled", "boolean", "Disable all changes."],
    ],
  },
  "approval-stack": {
    usage: `"use client";

import { ApprovalStack } from "@/components/ui/approval-stack";

const items = [
  { id: "1", title: "Merge pull request", detail: "Navigation fix" },
  { id: "2", title: "Publish notes", detail: "December updates" },
];

export function ReviewQueue() {
  return <ApprovalStack items={items} onChange={console.log} />;
}`,
    keyboard:
      "Use Tab to reach Skip, Undo and Approve. Press Space or Enter to act. A live message announces the next request.",
    note: "Swipe right to approve or left to skip. Pull back to the center to cancel, or use Undo to bring back the last request. Decisions stay local. Check permissions in your app before applying them on the server.",
    props: [
      [
        "items",
        "ApprovalItem[]",
        "Required. Each request has a unique id, title, detail and optional icon.",
      ],
      [
        "onChange",
        "(items: Decision[]) => void",
        "Receives the full history after a verdict, undo or reset. Each entry has id and verdict, either approved or skipped.",
      ],
      ["swipe", "boolean", "Enable swipe gestures. Defaults to true."],
    ],
  },
  "intent-button": {
    usage: `"use client";

import { useState } from "react";
import { IntentButton } from "@/components/ui/intent-button";

export function Draft() {
  const [archived, setArchived] = useState(false);
  return (
    <>
      <p>{archived ? "Archived" : "Draft"}</p>
      <IntentButton
        label="Archive"
        successLabel="Archived"
        onCommit={() => setArchived(true)}
        onUndo={() => setArchived(false)}
      />
    </>
  );
}`,
    keyboard:
      "Activate with Enter or Space. Press Escape during confirmation to cancel. Success and failure messages remain available until you act.",
    note: "Choose Archive, confirm, then undo. Callbacks may return promises. A rejection displays a retry control. The preview only changes its example draft.",
    props: [
      ["label", "string", "Required. The action name."],
      ["onCommit", "() => void | Promise<void>", "Required. The action to run after confirmation."],
      ["onUndo", "() => void | Promise<void>", "Reverse the action. Omit to make success final."],
      ["successLabel", "string", "Completion message. Defaults to Done."],
      ["icon", "ReactNode", "Optional leading icon."],
      ["confirm", "boolean", "Show the confirmation step. Defaults to true."],
      ["disabled", "boolean", "Disable interaction."],
    ],
  },
  "dither-form": {
    usage: `import { DitherForm } from "@/components/ui/dither-form";

export function Print() {
  return <DitherForm shape="knot" spacing={3} className="max-w-sm" />;
}`,
    keyboard:
      "With the sculpture focused, use the arrows to rotate it or Home to reset. The controls turn in 30-degree steps, reset and download.",
    note: "Grab the turning sculpture to hold it, then drag and release for a gentle spin. Pause to set an exact angle. The light stays fixed as the form turns, and the PNG captures the current view.",
    props: [
      [
        "shape",
        '"knot" | "bloom" | "orbit"',
        "Centerline used to build the sculpture. Defaults to knot.",
      ],
      ["spacing", "number", "Distance between dot centers in CSS pixels. Minimum 1.2, default 3."],
      [
        "autoRotate",
        "boolean",
        "Enable automatic rotation and a play/pause button. Defaults to true. Starts paused with reduced motion.",
      ],
      [
        "controls",
        "boolean",
        "Show step, reset and PNG controls. Defaults to true. The playback button stays available when auto-rotation is enabled.",
      ],
    ],
  },
  "context-budget": {
    usage: `import { ContextBudget } from "@/components/ui/context-budget";

const sources = [
  { id: "base", label: "System", tokens: 1200, required: true },
  { id: "notes", label: "Notes", tokens: 4100 },
  { id: "docs", label: "Docs", tokens: 3200 },
];

export function Context() {
  return <ContextBudget sources={sources} limit={8000} />;
}`,
    keyboard:
      "Tab between optional sources and press Space to include or exclude one. A live region reports how many tokens remain or how far above the limit you are.",
    note: "The host supplies token counts. Fit to limit removes the largest optional sources first and leaves required sources in place. It never calls a model.",
    props: [
      [
        "sources",
        "ContextSource[]",
        "Required. Provide a unique id, label, non-negative integer tokens and an optional required flag.",
      ],
      ["limit", "number", "Required. Positive integer token budget."],
      [
        "onChange",
        "(ids: string[], tokens: number) => void",
        "Receives selected ids and their combined cost.",
      ],
    ],
  },
  "signal-window": {
    usage: `import { SignalWindow } from "@/components/ui/signal-window";

const samples = Array.from({ length: 192 }, (_, i) =>
  Math.sin(i * 0.7) * Math.cos(i * 0.054)
);

export function Waveform() {
  return <SignalWindow samples={samples} duration={12} initialRange={[48, 144]} />;
}`,
    keyboard:
      "Tab to the start or end handle. Use the arrow keys for one sample at a time, or Home and End for each handle’s limits. Reset restores the initial selection.",
    note: "Drag either handle to trim the signal. Drag the shaded region to move it, or tap outside to extend it. The peak uses every sample in the selection, including those too close together to draw separately.",
    props: [
      [
        "samples",
        "readonly number[]",
        "Required. Amplitudes from −1 to 1, sampled at equal intervals.",
      ],
      ["duration", "number", "Required. Length of the full signal in seconds."],
      ["label", "string", "Name above the waveform. Defaults to Signal."],
      [
        "initialRange",
        "readonly [number, number]",
        "First included and first excluded sample indices. Defaults to 23% through 72%.",
      ],
      [
        "onChange",
        "(selection: SignalSelection) => void",
        "Receives start, end and the largest absolute amplitude. Use samples.slice(start, end) for the selected data.",
      ],
    ],
  },
  "overlap-clock": {
    usage: `import { OverlapClock } from "@/components/ui/overlap-clock";

const zones = [
  { label: "New York", timeZone: "America/New_York" },
  { label: "London", timeZone: "Europe/London" },
];

export function Handoff() {
  return <OverlapClock date="2026-10-28" zones={zones} initialMinute={870} />;
}`,
    keyboard:
      "Focus the time scale and use Left or Right to move by 30 minutes. Home and End select the first or last start time. Find overlap jumps to the next shared slot.",
    note: "Move the marker along one UTC day. Orange ticks mark half hours that fit every local schedule. The clocks account for daylight saving and show when a city is a day ahead or behind. Next slot wraps to the first shared time on this date.",
    props: [
      ["date", "string", "Required. Calendar day in YYYY-MM-DD format, in UTC."],
      [
        "zones",
        "readonly ClockZone[]",
        "Required. Each zone takes a label, an IANA timeZone and optional local hours such as [9, 17] or [22, 6]. Defaults to 9 through 17, excluding 17.",
      ],
      [
        "initialMinute",
        "number",
        "Minutes after midnight UTC. Snaps to the nearest half hour. Defaults to 840.",
      ],
      [
        "onChange",
        "(utc: string, shared: boolean) => void",
        "Receives the ISO timestamp and whether everyone is available for the full slot.",
      ],
    ],
  },
  "paper-receipt": {
    usage: `import { PaperReceipt } from "@/components/ui/paper-receipt";

const items = [
  { label: "Art print", amount: 1800 },
  { label: "Postcard", amount: 250, quantity: 2 },
];

export function OrderSummary() {
  return <PaperReceipt merchant="Corner Press" reference="No. 0148" items={items} />;
}`,
    keyboard:
      "Use Enter or Space on the item count to expand or collapse the receipt. Tab to TXT to save the complete item list.",
    note: "Open the receipt to check each line. The text download includes every item even when the paper is folded. Amounts use integer arithmetic, so adding prices in cents preserves the exact total.",
    props: [
      ["merchant", "string", "Required. Heading on the receipt."],
      [
        "reference",
        "string",
        "Required. Displayed below the merchant and used for the download name.",
      ],
      [
        "items",
        "readonly ReceiptLine[]",
        "Required. Each line has a label, an integer amount in minor units and an optional positive integer quantity. Use negative amounts for discounts.",
      ],
      [
        "currency",
        "string",
        "Currency code. Defaults to USD. An amount of 250 is $2.50 in USD and ¥250 in JPY.",
      ],
      ["locale", "string", "Number formatting locale. Defaults to en-US."],
      ["defaultOpen", "boolean", "Show all line items on first render. Defaults to false."],
    ],
  },
  "agent-trace": {
    usage: `"use client";

import { useState } from "react";
import { AgentTrace, type TraceStep } from "@/components/ui/agent-trace";

const rows = ["Ada@example.com", "ada@example.com"];

export function ImportTrace() {
  const [emails, setEmails] = useState(rows);
  const unique = [...new Set(emails.map(email => email.trim().toLowerCase()))];
  const duplicate = unique.length < emails.length;
  const steps: TraceStep[] = [
    { id: "read", label: "Read file", status: "complete", detail: "Read 2 rows." },
    {
      id: "check",
      label: "Check addresses",
      status: duplicate ? "failed" : "complete",
      detail: duplicate ? "Retry to merge duplicates." : emails.join("\\n"),
    },
  ];
  return <AgentTrace steps={steps} onRetry={() => setEmails(unique)} />;
}`,
    keyboard:
      "Press Enter or Space on a step to inspect its output. Tab to Retry in a failed step. Focus returns to its heading when the attempt starts.",
    note: "The first failure opens automatically. Expand any step to see its output. The research example simulates finding a missing page number. The Contacts example normalizes a local address list and removes duplicates. In your app, update the steps from your own run.",
    props: [
      ["title", "string", "Visible run name. Defaults to Agent run."],
      [
        "steps",
        "readonly TraceStep[]",
        "Required. Ordered steps with unique id, label, detail and a status of pending, running, complete or failed.",
      ],
      [
        "onRetry",
        "(id: string) => void | Promise<void>",
        "Called for a failed step. Update its status and detail in the parent. Reject the promise to show an error and allow another attempt.",
      ],
    ],
  },
  "revision-rail": {
    usage: `"use client";

import { RevisionRail } from "@/components/ui/revision-rail";

const revisions = ["Clay", "Sky", "Mint"].map((name, i) => {
  const color = ["#da693f", "#9fbdda", "#a6c4ad"][i];
  return {
    id: name,
    label: name,
    preview: <div style={{ background: color, height: 120 }} />,
    thumbnail: <span style={{ background: color, width: "100%", height: 32 }} />,
  };
});

export function PaletteHistory() {
  return <RevisionRail revisions={revisions} onRestore={console.log} />;
}`,
    keyboard:
      "Tab to the selected thumbnail. Left and Right preview adjacent versions. Home and End jump to the first or last version. Tab back to Restore and press Enter to commit.",
    note: "Try a different print. The selected thumbnail only changes the preview. Restore makes the selection current. Undo reopens the version it replaced.",
    props: [
      [
        "revisions",
        "readonly Revision[]",
        "Required. Entries in order with a unique id, label, preview and optional thumbnail. Use non-interactive thumbnail content. Missing thumbnails use their position.",
      ],
      [
        "initialId",
        "string",
        "Working version when the control mounts. Defaults to the last entry.",
      ],
      [
        "onRestore",
        "(id: string) => void",
        "Receives the new current version after a restore or undo. Browsing alone does not trigger this callback.",
      ],
    ],
  },
  "patch-review": {
    usage: `import { PatchReview } from "@/components/ui/patch-review";

const parts = [
  "export const settings = {\\n  ",
  { id: "delay", before: "timeout: 3000,", after: "timeout: 8000," },
  "\\n  ",
  { id: "retry", before: "retries: 1,", after: "retries: 3," },
  "\\n};",
];

export function ReviewSettings() {
  return <PatchReview parts={parts} filename="settings.ts" />;
}`,
    keyboard:
      "Use Tab to reach the change arrows, Keep and Apply. Enter or Space records a choice. Open Result to select the merged text or use Copy result.",
    note: "Keep preserves the original segment. Apply chooses the suggestion. Each choice moves to the next undecided change. Use the arrows to revisit a decision. The merged result keeps unreviewed text intact.",
    props: [
      [
        "filename",
        "string",
        "Required. A descriptive file name for the header. No file is read or written.",
      ],
      [
        "parts",
        "readonly (string | Patch)[]",
        "Required. Mix unchanged strings and patches with unique id, before and after text. Include spaces and line breaks exactly where they belong.",
      ],
      [
        "onChange",
        "(result: string, accepted: string[]) => void",
        "Receives the merged text and accepted patch IDs in document order.",
      ],
    ],
  },
};
