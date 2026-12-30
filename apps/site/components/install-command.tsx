"use client";

import { useSyncExternalStore } from "react";
import { Terminal } from "lucide-react";
import type { Slug } from "@ordinary/registry/catalog";
import { CopyButton } from "./copy-button";

const runners = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx" };
const subscribe = () => () => {};
type Runner = keyof typeof runners;
const key = "ordinary-package-manager";
function watch(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}
let transient: Runner = "npm";
function preference(): Runner {
  try {
    const saved = localStorage.getItem(key);
    if (saved && Object.hasOwn(runners, saved)) return saved as Runner;
  } catch {
    /* Storage can be disabled by the browser. */
  }
  return transient;
}
function selectRunner(name: Runner) {
  transient = name;
  try {
    localStorage.setItem(key, name);
  } catch {
    /* Retain the choice in memory on this page. */
  }
  window.dispatchEvent(new Event(key));
}

export function InstallCommand({ slug, init = false }: { slug?: Slug; init?: boolean }) {
  const origin = useSyncExternalStore(
    subscribe,
    () => location.origin,
    () => "http://localhost:3000",
  );
  const runner = useSyncExternalStore(watch, preference, () => "npm" as const);
  const command = `${runners[runner]} shadcn@latest ${init ? "init" : `add ${origin}/r/${slug}.json`}`;
  return (
    <div className="install-command">
      <div className="code-bar">
        <div role="group" aria-label="Package manager">
          {(Object.keys(runners) as (keyof typeof runners)[]).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={name === runner}
              onClick={() => selectRunner(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <CopyButton text={command} label="Copy command" iconOnly />
      </div>
      <div className="command-line">
        <Terminal size={16} />
        <code>{command}</code>
      </div>
    </div>
  );
}
