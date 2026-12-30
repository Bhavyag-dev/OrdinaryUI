"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  FileCode2,
  SquareCode,
  SquareTerminal,
  WandSparkles,
} from "lucide-react";
import type { Item } from "@ordinary/registry/catalog";
import { repositoryUrl } from "./brand";
import { useCopy } from "./copy-button";
import type { Values } from "./example";
import { useInstallCommand } from "./install-command";

const raw = repositoryUrl.replace("github.com", "raw.githubusercontent.com") + "/main";

function integrationPrompt(item: Item, settings: Values, command?: string) {
  const { slug, name, extension, dependencies, description } = item;
  const filename = `${slug}.${extension}`;
  const language = extension === "jsx" ? "JavaScript" : "TypeScript";
  return [
    `Add OrdinaryUI’s ${name} to my React 19 project using ${language} and Tailwind CSS v4. ${description}`,
    command && `Install with ${command} or use the source below if the registry is unreachable.`,
    `Source for components/ui/${filename} (${dependencies.join(", ")}): ${raw}/packages/registry/src/${filename}`,
    `Example: ${raw}/apps/site/examples/${filename}`,
    `In the example, change the import to "@/components/ui/${slug}" and render Preview with these props: ${JSON.stringify(settings)}.`,
    slug === "image-compare" &&
      `Save cobalt-ridge.png and cloud-range.png from ${raw}/apps/site/public/backgrounds/ in public/backgrounds/.`,
    "Match the surrounding layout and preserve keyboard and reduced-motion support.",
  ]
    .filter(Boolean)
    .join("\n");
}

type Props = {
  item: Item;
  source: string;
  example: string;
  settings: Values;
};

export function AiActions({ item, source, example, settings }: Props) {
  const { command } = useInstallCommand(item.slug);
  const { trigger, copied, copy, fallback } = useCopy("Copy for AI");
  const prompt = integrationPrompt(item, settings, command);
  // Web assistants cannot reach a registry running on the visitor's machine.
  const query = encodeURIComponent(integrationPrompt(item, settings));
  const actions = [
    { icon: WandSparkles, label: "Copy prompt", text: prompt },
    { icon: SquareCode, label: "Copy configured code", text: example },
    { icon: FileCode2, label: "Copy component source", text: source },
    { icon: SquareTerminal, label: "Copy install command", text: command },
  ];
  const services = [
    {
      icon: "cursor",
      name: "Cursor",
      href: "https://cursor.com/link/prompt?text=" + encodeURIComponent(prompt),
    },
    { icon: "openai", name: "ChatGPT", href: "https://chatgpt.com/?q=" + query },
    { icon: "claude", name: "Claude", href: "https://claude.ai/new?q=" + query },
    { icon: "v0", name: "v0", href: "https://v0.app/chat?q=" + query },
  ];
  const done = actions.some(({ text }) => text === copied);

  return (
    <>
      <Menu.Root modal={false}>
        <Menu.Trigger ref={trigger} className="ai-trigger" aria-label="Copy for AI">
          {done ? <Check size={15} /> : <Copy size={15} />}
          <span role="status">{done ? "Copied" : "Copy for AI"}</span>
          <ChevronDown size={14} />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content className="ai-menu" align="end" sideOffset={8} collisionPadding={12} loop>
            <Menu.Label className="ai-section">
              Copy <span>{item.extension.toUpperCase()}</span>
            </Menu.Label>
            {actions.map(({ icon: Icon, label, text }) => (
              <Menu.Item key={label} onSelect={() => void copy(text)}>
                <Icon size={16} />
                {label}
                {copied === text && <Check className="end-icon" size={14} />}
              </Menu.Item>
            ))}
            <Menu.Separator />
            <Menu.Label className="ai-section">Open in</Menu.Label>
            {services.map(({ name, icon, href }) => (
              <Menu.Item asChild key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Open ${name} with your preview settings`}
                >
                  <span
                    className="provider-icon"
                    aria-hidden="true"
                    style={{ maskImage: `url(/providers/${icon}.svg)` }}
                  />
                  Open in {name}
                  <ArrowUpRight className="end-icon" size={14} />
                </a>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      {fallback}
    </>
  );
}
