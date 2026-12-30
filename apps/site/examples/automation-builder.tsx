"use client";

import { useRef } from "react";
import {
  AtSign,
  Building2,
  CalendarDays,
  ClipboardList,
  FileJson,
  FilePenLine,
  Flag,
  FormInput,
  Hash,
  Headphones,
  ListChecks,
  Mail,
  Mic,
  NotebookPen,
  Rows3,
  ScanText,
  Tag,
  TextAlignStart,
  UserRound,
  BookOpen,
  FileText,
} from "lucide-react";
import {
  AutomationBuilder,
  type AutomationCombiner,
  type AutomationRecipe,
  type AutomationStep,
} from "@ordinary/registry/automation-builder";

const samples = [
  {
    id: "Email",
    icon: Mail,
    detail: "New mail",
    text: "Mira will send Northstar the revised proposal by Friday.",
    company: "Northstar",
    topic: "Sales",
    priority: "High",
    contact: "sales@northstar.example",
    ref: "IN-184",
  },
  {
    id: "Form",
    icon: FormInput,
    detail: "New lead",
    text: "Arun will schedule a demo for 40 seats by Monday.",
    company: "Peak Studio",
    topic: "Enterprise",
    priority: "High",
    contact: "sam@peak.example",
    ref: "LD-203",
  },
  {
    id: "Ticket",
    icon: Headphones,
    detail: "Support",
    text: "Nina will investigate a failed payment by noon.",
    company: "Archive Lab",
    topic: "Billing",
    priority: "Urgent",
    contact: "ada@archive.example",
    ref: "CS-428",
  },
  {
    id: "Call",
    icon: Mic,
    detail: "Transcript",
    text: "Elena will share the onboarding prototype by Tuesday.",
    company: "Alto",
    topic: "Design",
    priority: "Normal",
    contact: "dev@alto.example",
    ref: "MT-027",
  },
  {
    id: "File",
    icon: BookOpen,
    detail: "Report",
    text: "Jules will compare the search benchmarks by Thursday.",
    company: "Atlas",
    topic: "Research",
    priority: "Normal",
    contact: "team@atlas.example",
    ref: "RF-017",
  },
];

export function Preview({
  title,
  trigger,
  steps,
  combine,
  destination,
  delay,
  failOnce,
  onChange,
}: {
  title: string;
  trigger: string;
  steps: string;
  combine: string;
  destination: string;
  delay: number;
  failOnce: boolean;
  onChange?: (recipe: AutomationRecipe) => void;
}) {
  const shouldFail = useRef(failOnce);
  const [action, ...branches] = steps.split(",");

  // Simulate different response times. No sample leaves the page.
  async function wait(signal: AbortSignal, multiplier = 1) {
    await new Promise((resolve) => setTimeout(resolve, delay * multiplier));
    signal.throwIfAborted();
  }

  const triggers = samples.map(({ id, icon: Icon, detail, text }) => ({
    id,
    label: id,
    detail,
    icon: <Icon />,
    preview: text,
    async run(signal: AbortSignal) {
      await wait(signal, 0.8);
      return text;
    },
  }));

  const actions: AutomationStep[] = [
    { id: "Task", icon: ScanText, detail: "Extract" },
    { id: "Owner", icon: UserRound, detail: "Find user" },
    { id: "Due date", icon: CalendarDays, detail: "Parse date" },
    { id: "Priority", icon: Flag, detail: "Rank" },
    { id: "Company", icon: Building2, detail: "Match" },
    { id: "Topic", icon: Tag, detail: "Classify" },
    { id: "Contact", icon: AtSign, detail: "Find email" },
    { id: "Record ID", icon: Hash, detail: "Look up" },
  ].map(({ id, icon: Icon, detail }, i) => ({
    id,
    label: id,
    detail,
    icon: <Icon />,
    async run(input, signal) {
      await wait(signal, 0.9 + (i % 3) * 0.28);
      const sample = samples.find((entry) => entry.text === input)!;
      const [, owner, task, date] = /^(.+) will (.+) by (.+)\.$/.exec(input)!;
      const fields: Record<string, string> = {
        Task: task[0].toUpperCase() + task.slice(1),
        Owner: owner,
        "Due date": date,
        Priority: sample.priority,
        Company: sample.company,
        Topic: sample.topic,
        Contact: sample.contact,
        "Record ID": sample.ref,
      };
      return fields[id];
    },
  }));

  const combiners: AutomationCombiner[] = [
    { id: "Brief", icon: TextAlignStart, detail: "Merge" },
    { id: "Fields", icon: Rows3, detail: "Map data" },
    { id: "List", icon: ListChecks, detail: "Checklist" },
  ].map(({ id, icon: Icon, detail }) => ({
    id,
    label: id,
    detail,
    icon: <Icon />,
    async run(items, signal) {
      await wait(signal, 0.65);
      if (id === "Fields") return items.map(({ label, text }) => label + " — " + text).join("\n");
      if (id === "List")
        return items
          .map(({ id, label, text }) => (id === "Task" ? "- [ ] " + text : label + " — " + text))
          .join("\n");
      return items.map(({ text }) => text).join(" · ");
    },
  }));

  const destinations: AutomationStep[] = [
    { id: "Notes", icon: NotebookPen, detail: "Create" },
    { id: "JSON", icon: FileJson, detail: "Format" },
    { id: "Draft", icon: FilePenLine, detail: "Email" },
    { id: "Issue", icon: ClipboardList, detail: "Create" },
    { id: "Doc", icon: FileText, detail: "Write" },
  ].map(({ id, icon: Icon, detail }) => ({
    id,
    label: id,
    detail,
    icon: <Icon />,
    async run(result, signal) {
      await wait(signal, 0.8);
      if (shouldFail.current) {
        shouldFail.current = false;
        throw new Error("Simulated save failure");
      }
      if (id === "JSON") {
        const fields = result.split("\n").map((line) => line.split(" — "));
        return JSON.stringify(
          fields.every((parts) => parts.length === 2) ? Object.fromEntries(fields) : { result },
        );
      }
      if (id === "Draft") return "Hi team,\n\n" + result + "\n\nThanks!";
      if (id === "Issue") return "Open · " + result;
      if (id === "Doc") return "# Summary\n\n" + result;
      return result;
    },
  }));

  return (
    <AutomationBuilder
      title={title}
      triggers={triggers}
      actions={actions}
      combiners={combiners}
      destinations={destinations}
      defaultValue={{ trigger, action, branches, combine, destination }}
      onChange={onChange}
    />
  );
}
