"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Box,
  ChevronDown,
  Layers,
  SlidersHorizontal,
  Workflow,
  Disc3,
  type LucideIcon,
} from "lucide-react";
import { catalog, findItem, itemHref, type Slug } from "@ordinary/registry/catalog";
import { Preview as Builder } from "@/examples/automation-builder";
import { Preview as Approval } from "@/examples/approval-stack";
import { Preview as Transcript } from "@/examples/voice-transcript";
import { Preview as Dial } from "@/examples/mechanical-dial";
import { Preview as Blend } from "@/examples/prompt-blend";
import { PreviewButton } from "./demo-preview";
import { InstallCommand } from "./install-command";
import { useSculpture } from "./sculpture";

const selection = [
  {
    slug: "dither-form",
    icon: Box,
    hint: "Drag to spin or switch shapes.",
    demo: null,
  },
  {
    slug: "automation-builder",
    icon: Workflow,
    hint: "Add an action or test the full workflow.",
    demo: (
      <Builder
        title="Inbox follow-up"
        trigger="Email"
        steps="Task,Owner,Due date"
        combine="Brief"
        destination="Notes"
        delay={700}
        failOnce={false}
      />
    ),
  },
  {
    slug: "voice-transcript",
    icon: AudioLines,
    hint: "Select a word to jump to it.",
    demo: <Transcript label="Voice prompt" reply={false} autoPlay loop />,
  },
  {
    slug: "approval-stack",
    icon: Layers,
    hint: "Swipe to approve or skip.",
    demo: <Approval count={3} swipe />,
  },
  {
    slug: "prompt-blend",
    icon: SlidersHorizontal,
    hint: "Mix two writing styles.",
    demo: <Blend left="Precise" right="Playful" weight={65} />,
  },
  {
    slug: "mechanical-dial",
    icon: Disc3,
    hint: "Turn to adjust the volume.",
    demo: <Dial label="Volume" value={65} unit="%" min={0} max={100} step={1} disabled={false} />,
  },
] satisfies { slug: Slug; icon: LucideIcon; hint: string; demo: React.ReactNode }[];

const examples = selection.map(({ slug, ...entry }) => ({ ...entry, item: findItem(slug)! }));

export function Spotlight() {
  const [selected, setSelected] = useState(0);
  const { item, demo, hint, icon: CurrentIcon } = examples[selected];
  const sculpture = useSculpture();
  const href = item.slug === "dither-form" ? sculpture.href : itemHref(item);
  return (
    <section className="wrap spotlight" id="components" aria-labelledby="spotlight-title">
      <div className="spotlight-heading">
        <h2 id="spotlight-title">Inside the library</h2>
        <Link href="/components">
          View all {catalog.length} <span>components</span> <ArrowRight size={17} />
        </Link>
      </div>
      <div className="spotlight-body">
        <div className="spotlight-choices" role="group" aria-label="Featured components">
          {examples.map(({ item: entry, hint: description, icon: Icon }, index) => (
            <button
              key={entry.slug}
              type="button"
              aria-pressed={index === selected}
              aria-controls="live-example"
              onClick={() => setSelected(index)}
            >
              <Icon size={21} />
              <span>
                {entry.name}
                <small>{description}</small>
              </span>
              <ArrowRight size={17} />
            </button>
          ))}
        </div>
        <div className="spotlight-mobile">
          <label>
            <CurrentIcon size={20} />
            <select
              aria-label="Featured component"
              value={selected}
              onChange={(e) => setSelected(Number(e.target.value))}
            >
              {examples.map(({ item: entry }, index) => (
                <option key={entry.slug} value={index}>
                  {entry.name}
                </option>
              ))}
            </select>
            <ChevronDown size={17} />
          </label>
          <p>{hint}</p>
        </div>
        <div
          className="spotlight-player"
          id="live-example"
          aria-label={item.name + " preview"}
          role="region"
        >
          <div className="spotlight-stage">
            <div className="spotlight-content" key={item.slug}>
              {demo ?? sculpture.figure}
            </div>
          </div>
          <div className="spotlight-actions">
            <PreviewButton item={item} label />
            <Link href={href}>
              Open {item.name} <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>
      <div className="spotlight-install">
        <div>
          <h2>Make it yours.</h2>
          <p>
            The shadcn CLI adds {item.name} to your project as one editable{" "}
            {item.extension === "jsx" ? "JavaScript" : "TypeScript"} file.
          </p>
          <Link href="/docs/installation">
            Installation guide <ArrowRight size={16} />
          </Link>
        </div>
        <InstallCommand slug={item.slug} />
      </div>
    </section>
  );
}
