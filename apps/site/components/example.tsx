"use client";

import type { ComponentProps, ComponentType, ReactElement } from "react";
import type { Slug } from "@ordinary/registry/catalog";
import { Preview as Builder } from "@/examples/automation-builder";
import { Preview as Schedule } from "@/examples/agent-schedule";
import { Preview as Chat } from "@/examples/context-chat";
import { Preview as Router } from "@/examples/workflow-router";
import { Preview as Dial } from "@/examples/mechanical-dial";
import { Preview as Stack } from "@/examples/approval-stack";
import { Preview as Clock } from "@/examples/overlap-clock";
import { Preview as Signal } from "@/examples/signal-window";
import { Preview as Receipt } from "@/examples/paper-receipt";
import { Preview as Trace } from "@/examples/agent-trace";
import { Preview as History } from "@/examples/revision-rail";
import { Preview as Budget } from "@/examples/context-budget";
import { Preview as Intent } from "@/examples/intent-button";
import { Preview as Patch } from "@/examples/patch-review";
import { Preview as Sculpture } from "@/examples/dither-form";

import { Preview as CitationTabsDemo } from "@/examples/citation-tabs";

import { Preview as PromptBlendDemo } from "@/examples/prompt-blend";
import { Preview as ImageCompareDemo } from "@/examples/image-compare";

import { Preview as VoiceTranscriptDemo } from "@/examples/voice-transcript";

import { Preview as HoldButtonDemo } from "@/examples/hold-button";
import { Preview as SplitButtonDemo } from "@/examples/split-button";

import { Preview as PromptBuilderDemo } from "@/examples/prompt-builder";

export type Values = Record<string, string | boolean | number>;
export type Field = { key: string; label: string } & (
  | { type: "range"; min: number; max: number; step: number; unit?: string }
  | { type: "select" | "sequence"; options: string[] }
  | { type: "text"; length: number }
  | { type: "date" | "checkbox" }
);
type Preset<T> = { label: string; props: T };
type Demo = {
  variants: Preset<Values>[];
  controls: (variant: number) => Field[];
  render: (values: Values, onEdit?: (values: Values) => void) => ReactElement;
};

// Keep each example independently copyable. The type of its props checks every preset.
function demo<T extends Values>(
  Component: ComponentType<T>,
  variants: Preset<NoInfer<T>>[],
  fields:
    | ((variant: number) => Array<Field & { key: keyof NoInfer<T> & string }>)
    | Array<Field & { key: keyof NoInfer<T> & string }>,
  interactive?: (props: NoInfer<T>, onEdit: (values: Values) => void) => ReactElement,
): Demo {
  return {
    variants,
    controls: typeof fields === "function" ? fields : () => fields,
    render: (values, onEdit) =>
      interactive && onEdit ? interactive(values as T, onEdit) : <Component {...(values as T)} />,
  };
}

export const demos: Record<Slug, Demo> = {
  "automation-builder": demo<Omit<ComponentProps<typeof Builder>, "onChange">>(
    Builder,
    [
      {
        label: "Follow-up",
        props: {
          title: "Inbox follow-up",
          trigger: "Email",
          steps: "Task,Owner,Due date",
          combine: "Brief",
          destination: "Notes",
          delay: 700,
          failOnce: false,
        },
      },
      {
        label: "Leads",
        props: {
          title: "Lead intake",
          trigger: "Form",
          steps: "Company,Contact,Priority",
          combine: "Fields",
          destination: "JSON",
          delay: 600,
          failOnce: false,
        },
      },
      {
        label: "Support",
        props: {
          title: "Ticket triage",
          trigger: "Ticket",
          steps: "Topic,Priority,Owner,Record ID",
          combine: "Brief",
          destination: "Issue",
          delay: 700,
          failOnce: false,
        },
      },
      {
        label: "Meetings",
        props: {
          title: "Meeting notes",
          trigger: "Call",
          steps: "Task,Owner,Due date",
          combine: "List",
          destination: "Draft",
          delay: 600,
          failOnce: false,
        },
      },
      {
        label: "Research",
        props: {
          title: "Report review",
          trigger: "File",
          steps: "Topic,Company,Record ID",
          combine: "Fields",
          destination: "Doc",
          delay: 700,
          failOnce: false,
        },
      },
      {
        label: "Retry",
        props: {
          title: "Retry a save",
          trigger: "Form",
          steps: "Owner,Company,Due date",
          combine: "Brief",
          destination: "JSON",
          delay: 700,
          failOnce: true,
        },
      },
    ],
    [
      { key: "title", label: "Workflow name", type: "text", length: 36 },
      {
        key: "trigger",
        label: "Trigger",
        type: "select",
        options: ["Email", "Form", "Ticket", "Call", "File"],
      },
      {
        key: "steps",
        label: "Actions",
        type: "sequence",
        options: [
          "Task",
          "Owner",
          "Due date",
          "Priority",
          "Company",
          "Topic",
          "Contact",
          "Record ID",
        ],
      },
      { key: "combine", label: "Merge as", type: "select", options: ["Brief", "Fields", "List"] },
      {
        key: "destination",
        label: "Save to",
        type: "select",
        options: ["Notes", "JSON", "Draft", "Issue", "Doc"],
      },
      {
        key: "delay",
        label: "Step duration",
        type: "range",
        min: 300,
        max: 1800,
        step: 100,
        unit: "ms",
      },
      { key: "failOnce", label: "Fail the first save", type: "checkbox" },
    ],
    (props, edit) => (
      <Builder
        {...props}
        onChange={({ trigger, action, branches = [], combine, destination }) =>
          edit({
            trigger,
            steps: [action, ...branches].join(","),
            combine: combine ?? props.combine,
            destination,
          })
        }
      />
    ),
  ),
  "agent-schedule": demo(
    Schedule,
    [
      {
        label: "Morning",
        props: { title: "Morning brief", initialMinute: 510, repeat: "Weekdays", enabled: true },
      },
      {
        label: "Evening",
        props: { title: "Weekly digest", initialMinute: 1200, repeat: "Fridays", enabled: true },
      },
    ],
    [
      { key: "title", label: "Task name", type: "text", length: 28 },
      {
        key: "initialMinute",
        label: "Start time (UTC)",
        type: "range",
        min: 0,
        max: 1425,
        step: 15,
      },
      {
        key: "repeat",
        label: "Repeat",
        type: "select",
        options: ["Weekdays", "Fridays", "Weekends", "Every day"],
      },
      { key: "enabled", label: "Enabled", type: "checkbox" },
    ],
  ),
  "context-chat": demo(
    Chat,
    [
      {
        label: "Launch",
        props: { design: false, empty: false, stream: true, placeholder: "Ask a follow-up…" },
      },
      {
        label: "Design",
        props: { design: true, empty: true, stream: true, placeholder: "Ask about the review…" },
      },
    ],
    [
      { key: "placeholder", label: "Placeholder", type: "text", length: 44 },
      { key: "stream", label: "Stream the answer", type: "checkbox" },
      { key: "empty", label: "Start with empty threads", type: "checkbox" },
    ],
  ),
  "workflow-router": demo(
    Router,
    [
      {
        label: "Support",
        props: { feedback: false, title: "Inbox triage", delay: 1400, showResult: true },
      },
      {
        label: "Feedback",
        props: { feedback: true, title: "Product feedback", delay: 1100, showResult: false },
      },
    ],
    [
      { key: "title", label: "Workflow name", type: "text", length: 32 },
      {
        key: "delay",
        label: "Demo latency",
        type: "range",
        min: 500,
        max: 4000,
        step: 100,
        unit: "ms",
      },
      { key: "showResult", label: "Show a previous result", type: "checkbox" },
    ],
  ),
  "mechanical-dial": demo(
    Dial,
    [
      {
        label: "Volume",
        props: {
          label: "Volume",
          value: 65,
          min: 0,
          max: 100,
          unit: "%",
          step: 1,
          disabled: false,
        },
      },
      {
        label: "Temperature",
        props: {
          label: "Temperature",
          value: 22,
          min: 10,
          max: 32,
          unit: "°C",
          step: 0.5,
          disabled: false,
        },
      },
    ],
    (variant) => [
      { key: "label", label: "Label", type: "text", length: 18 },
      {
        key: "value",
        label: "Starting value",
        type: "range",
        min: variant ? 10 : 0,
        max: variant ? 32 : 100,
        step: variant ? 0.5 : 1,
        unit: variant ? "°C" : "%",
      },
      { key: "disabled", label: "Disabled", type: "checkbox" },
    ],
  ),
  "approval-stack": demo(
    Stack,
    [
      { label: "Swipe", props: { swipe: true, count: 3 } },
      { label: "Buttons only", props: { swipe: false, count: 3 } },
    ],
    [{ key: "count", label: "Requests", type: "range", min: 1, max: 3, step: 1 }],
  ),
  "overlap-clock": demo(
    Clock,
    [
      {
        label: "Shared hours",
        props: { globalTeam: false, date: "2026-10-28", initialMinute: 870 },
      },
      {
        label: "Global team",
        props: { globalTeam: true, date: "2026-10-28", initialMinute: 1050 },
      },
    ],
    [
      { key: "date", label: "UTC date", type: "date" },
      { key: "initialMinute", label: "Start (UTC)", type: "range", min: 0, max: 1410, step: 30 },
    ],
  ),
  "signal-window": demo(
    Signal,
    [
      { label: "Swells", props: { pulses: false, label: "Swells", duration: 12 } },
      { label: "Pulses", props: { pulses: true, label: "Pulses", duration: 8 } },
    ],
    [
      { key: "label", label: "Track name", type: "text", length: 26 },
      { key: "duration", label: "Duration", type: "range", min: 1, max: 60, step: 1, unit: "s" },
    ],
  ),
  "paper-receipt": demo(
    Receipt,
    [
      { label: "Summary", props: { merchant: "Corner Press", open: false, currency: "USD" } },
      { label: "Itemized", props: { merchant: "Corner Press", open: true, currency: "USD" } },
    ],
    [
      { key: "merchant", label: "Merchant", type: "text", length: 24 },
      {
        key: "currency",
        label: "Currency",
        type: "select",
        options: ["USD", "EUR", "GBP", "INR", "JPY"],
      },
    ],
  ),
  "agent-trace": demo(
    Trace,
    [
      {
        label: "Research",
        props: { research: true, complete: false, retry: true, title: "Research assistant" },
      },
      {
        label: "Contacts",
        props: { research: false, complete: false, retry: true, title: "Import contacts" },
      },
      {
        label: "Complete",
        props: { research: true, complete: true, retry: false, title: "Research assistant" },
      },
    ],
    (variant) =>
      variant === 2
        ? [{ key: "title", label: "Run name", type: "text", length: 32 }]
        : [
            { key: "title", label: "Run name", type: "text", length: 32 },
            { key: "retry", label: "Allow retry", type: "checkbox" },
          ],
  ),
  "revision-rail": demo(
    History,
    [
      { label: "Latest", props: { initialId: "Persimmon", count: 4 } },
      { label: "Earlier", props: { initialId: "Cobalt", count: 4 } },
    ],
    (variant) => [
      { key: "count", label: "Versions", type: "range", min: variant ? 3 : 2, max: 4, step: 1 },
    ],
  ),
  "context-budget": demo(
    Budget,
    [
      { label: "8k limit", props: { limit: 8000, pinned: true } },
      { label: "16k limit", props: { limit: 16000, pinned: true } },
    ],
    [
      { key: "limit", label: "Token limit", type: "range", min: 1000, max: 20000, step: 500 },
      { key: "pinned", label: "Pin system instructions", type: "checkbox" },
    ],
  ),
  "intent-button": demo(
    Intent,
    [
      { label: "Confirm", props: { confirm: true, title: "Release notes", undo: true } },
      { label: "One click", props: { confirm: false, title: "Release notes", undo: true } },
    ],
    [
      { key: "title", label: "Draft name", type: "text", length: 24 },
      { key: "undo", label: "Allow undo", type: "checkbox" },
    ],
  ),
  "patch-review": demo(
    Patch,
    [
      { label: "TypeScript", props: { prose: false, filename: "settings.ts" } },
      { label: "Markdown", props: { prose: true, filename: "release.md" } },
    ],
    [{ key: "filename", label: "File name", type: "text", length: 32 }],
  ),
  "dither-form": demo(
    Sculpture,
    [
      { label: "Knot", props: { shape: "knot", controls: true, spacing: 3, autoRotate: true } },
      { label: "Bloom", props: { shape: "bloom", controls: true, spacing: 3, autoRotate: true } },
      { label: "Orbit", props: { shape: "orbit", controls: true, spacing: 3, autoRotate: true } },
    ],
    [
      {
        key: "spacing",
        label: "Dot spacing",
        type: "range",
        min: 1.5,
        max: 9,
        step: 0.5,
        unit: "px",
      },
      { key: "autoRotate", label: "Enable auto-rotation", type: "checkbox" },
      { key: "controls", label: "Show tools", type: "checkbox" },
    ],
  ),
  "citation-tabs": demo(
    CitationTabsDemo,
    [
      { label: "Guides", props: { linked: true, count: 3 } },
      { label: "Interviews", props: { linked: false, count: 3 } },
    ],
    [{ key: "count", label: "Sources", type: "range", min: 1, max: 3, step: 1 }],
  ),
  "prompt-blend": demo(
    PromptBlendDemo,
    [
      { label: "Writing", props: { left: "Precise", right: "Playful", weight: 65 } },
      { label: "Image", props: { left: "Watercolor", right: "Ink", weight: 38 } },
    ],
    [
      { key: "left", label: "First style", type: "text", length: 18 },
      { key: "right", label: "Second style", type: "text", length: 18 },
      { key: "weight", label: "First weight", type: "range", min: 0, max: 100, step: 1, unit: "%" },
    ],
  ),
  "image-compare": demo(
    ImageCompareDemo,
    [
      { label: "Ridge first", props: { reversed: false, position: 50, reveal: true } },
      { label: "Clouds first", props: { reversed: true, position: 35, reveal: false } },
    ],
    [
      {
        key: "position",
        label: "Starting split",
        type: "range",
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
      },
      { key: "reveal", label: "Show the drag gesture", type: "checkbox" },
    ],
  ),
  "voice-transcript": demo(
    VoiceTranscriptDemo,
    [
      {
        label: "Prompt",
        props: { reply: false, autoPlay: true, loop: true, label: "Voice prompt" },
      },
      {
        label: "Reply",
        props: { reply: true, autoPlay: true, loop: false, label: "Assistant reply" },
      },
    ],
    [
      { key: "label", label: "Heading", type: "text", length: 24 },
      { key: "autoPlay", label: "Play captions", type: "checkbox" },
      { key: "loop", label: "Repeat", type: "checkbox" },
    ],
  ),
  "hold-button": demo(
    HoldButtonDemo,
    [
      { label: "Publish", props: { action: "publish", duration: 1100, disabled: false } },
      { label: "Send", props: { action: "send", duration: 850, disabled: false } },
    ],
    [
      { key: "action", label: "Action", type: "text", length: 15 },
      {
        key: "duration",
        label: "Hold time",
        type: "range",
        min: 500,
        max: 2500,
        step: 50,
        unit: "ms",
      },
      { key: "disabled", label: "Disabled", type: "checkbox" },
    ],
  ),
  "split-button": demo(
    SplitButtonDemo,
    [
      { label: "Text", props: { format: "txt", disabled: false, title: "Field notes" } },
      { label: "JSON", props: { format: "json", disabled: false, title: "Studio notes" } },
    ],
    [
      { key: "title", label: "File heading", type: "text", length: 45 },
      { key: "disabled", label: "Disabled", type: "checkbox" },
    ],
  ),
  "prompt-builder": demo(
    PromptBuilderDemo,
    [
      { label: "Writing", props: { art: false, subject: "designers" } },
      { label: "Painting", props: { art: true, subject: "lake" } },
    ],
    (variant) => [
      { key: "subject", label: variant ? "Subject" : "Audience", type: "text", length: 24 },
    ],
  ),
};

export function galleryExample(slug: Slug) {
  const demo = demos[slug];
  const variant = slug === "dither-form" ? "Bloom" : undefined;
  const preset = demo.variants.find((v) => v.label === variant) ?? demo.variants[0];
  return {
    href: `/components/${slug}${variant ? "?variant=" + variant : ""}`,
    preview:
      slug === "dither-form" ? (
        <div className="w-full max-w-[245px]">{demo.render({ ...preset.props, spacing: 2.6 })}</div>
      ) : (
        demo.render(preset.props)
      ),
  };
}
