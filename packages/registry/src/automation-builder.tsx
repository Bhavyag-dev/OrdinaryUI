"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Database,
  FileInput,
  GitMerge,
  ListTree,
  LoaderCircle,
  Plus,
  Play,
  Redo2,
  RotateCcw,
  ScanText,
  Square,
  Terminal,
  Trash2,
  Undo2,
  Workflow,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

type Choice = { id: string; label: string; detail?: string; icon?: ReactNode };
type Output = string | Promise<string>;
export type AutomationTrigger = Choice & {
  preview?: string;
  run: (signal: AbortSignal) => Output;
};
export type AutomationStep = Choice & {
  run: (input: string, signal: AbortSignal) => Output;
};
export type AutomationResult = { id: string; label: string; text: string };
export type AutomationCombiner = Choice & {
  run: (results: readonly AutomationResult[], signal: AbortSignal) => Output;
};
export type AutomationRecipe = {
  trigger: string;
  action: string;
  branches?: readonly string[];
  combine?: string;
  destination: string;
};
export type AutomationBuilderProps = {
  title?: string;
  triggers: readonly AutomationTrigger[];
  actions: readonly AutomationStep[];
  destinations: readonly AutomationStep[];
  combiners?: readonly AutomationCombiner[];
  defaultValue?: Partial<AutomationRecipe>;
  onChange?: (recipe: AutomationRecipe) => void;
  className?: string;
};

const joinText: AutomationCombiner = {
  id: "join",
  label: "Combine",
  run: (items) => items.map(({ text }) => text).join("\n"),
};

type Kind = "trigger" | "action" | "combine" | "destination";
type Step = {
  key: string;
  kind: Kind;
  choice: Choice;
  execute: (values: Record<string, string>, signal: AbortSignal) => Output;
};
type State = "ready" | "working" | "done" | "failed";
type Run = {
  key: string;
  phase: "running" | "stopped" | "error" | "done";
  pending: string[];
  failures: string[];
  values: Record<string, string>;
};

const stepMessages: Record<Kind, { running: string; error: string }> = {
  trigger: { running: "Reading input…", error: "Trigger failed" },
  action: { running: "Processing…", error: "Action failed" },
  combine: { running: "Combining…", error: "Merge failed" },
  destination: { running: "Saving…", error: "Save failed" },
};

function runStatus(run: Run | null, steps: Step[], preview?: string) {
  if (!run) return preview ? "Sample input" : "Ready";
  if (run.phase === "done") return "Test passed";
  if (run.phase === "stopped") return "Stopped";
  const [key] = run.phase === "error" ? run.failures : run.pending;
  const step = steps.find((step) => step.key === key);
  return step ? stepMessages[step.kind][run.phase] : "";
}

function useExecution(key: string, stages: Step[][]) {
  const [run, setRun] = useState<Run | null>(null);
  const current = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [key],
  );
  if (run && run.key !== key) setRun(null);

  async function start() {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    // Retain completed siblings on retry. A new run always starts with fresh input.
    const values: Record<string, string> = run?.phase === "error" ? { ...run.values } : {};
    const failures: string[] = [];
    const pending = new Set<string>();
    function publish(phase: Run["phase"]) {
      if (!signal.aborted)
        setRun({
          key,
          phase,
          values: { ...values },
          failures: [...failures],
          pending: [...pending],
        });
    }
    try {
      for (const stage of stages) {
        const todo = stage.filter((step) => !Object.hasOwn(values, step.key));
        if (!todo.length) continue;
        for (const step of todo) pending.add(step.key);
        publish("running");
        await Promise.all(
          todo.map(async (step) => {
            try {
              values[step.key] = await step.execute(values, signal);
            } catch {
              failures.push(step.key);
            }
            pending.delete(step.key);
            if (pending.size) publish("running");
          }),
        );
        if (signal.aborted) return;
        if (failures.length) {
          publish("error");
          return;
        }
      }
      publish("done");
    } finally {
      if (current.current === controller) current.current = null;
    }
  }

  function stop() {
    current.current?.abort();
    current.current = null;
    if (run) setRun({ ...run, phase: "stopped", pending: [] });
  }
  function state(id: string): State {
    if (run?.pending.includes(id)) return "working";
    if (run?.failures.includes(id)) return "failed";
    return run && Object.hasOwn(run.values, id) ? "done" : "ready";
  }
  return { run, start, stop, state };
}

const roles = {
  trigger: "Trigger",
  action: "AI action",
  combine: "Merge",
  destination: "Destination",
};
const icons = { trigger: FileInput, action: ScanText, combine: GitMerge, destination: Database };
const iconStyles = {
  trigger: "bg-[#e9f1ff] text-[#1b58b9] dark:bg-[#253551] dark:text-[#9dc4ff]",
  action: "bg-[#f0edff] text-[#6140c6] dark:bg-[#383055] dark:text-[#c7b8ff]",
  combine: "bg-[#edeeee] text-[#383e47] dark:bg-[#393c42] dark:text-[#eff1f7]",
  destination: "bg-[#e1f5ee] text-[#087451] dark:bg-[#193e35] dark:text-[#86e8c2]",
};
const port =
  "@max-[14rem]/flow:hidden absolute top-1/2 z-10 size-2 -translate-y-1/2 rounded-full border-[1.5px] bg-white dark:bg-[#24272b]";
const itemStyle =
  "flex min-h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 outline-none focus-visible:outline-2! focus-visible:-outline-offset-2! focus-visible:outline-blue-600! dark:focus-visible:outline-blue-300! data-highlighted:bg-zinc-100 dark:data-highlighted:bg-white/10";
const buttonStyle =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[9px] text-[0.8125rem] font-medium transition-[background-color,color,scale] duration-150 ease-out motion-safe:enabled:active:scale-[.96] disabled:cursor-default disabled:opacity-40 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300";
const utility =
  buttonStyle +
  " size-8 text-zinc-600 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:active:scale-100 aria-[disabled=false]:hover:bg-zinc-100 dark:text-zinc-300 dark:aria-[disabled=false]:hover:bg-white/10";

function ChoiceIcon({ kind, item }: { kind: Kind; item: Choice }) {
  const Icon = icons[kind];
  return (
    <span
      aria-hidden="true"
      className={`grid size-8 shrink-0 place-items-center rounded-[9px] [&>svg]:size-[18px] ${iconStyles[kind]}`}
    >
      {item.icon ?? <Icon />}
    </span>
  );
}

function Picker({
  kind,
  title,
  options,
  pick,
  active,
  children,
  tools,
  onRemove,
}: {
  kind: Kind;
  title: string;
  options: readonly Choice[];
  pick: (id: string) => void;
  active?: string;
  children: ReactNode;
  tools?: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger asChild>{children}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          aria-label={title}
          loop
          align="center"
          sideOffset={8}
          collisionPadding={12}
          className="z-[100] w-[min(15rem,calc(100vw-24px))] max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto overscroll-contain rounded-[13px] border border-zinc-200 bg-white p-1 text-[0.8125rem] leading-[1.4] font-medium text-zinc-900 shadow-[0_12px_36px_-10px_#11182730,0_3px_8px_#1118270a] dark:border-zinc-600 dark:bg-[#24272b] dark:text-white"
        >
          <Menu.Label className="px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            {title}
          </Menu.Label>
          <Menu.Group>
            {options.map((item) => (
              <Menu.Item
                key={item.id}
                textValue={item.label}
                onSelect={() => pick(item.id)}
                className={
                  kind === "action"
                    ? itemStyle + " [&>span:first-child]:size-6 [&>span:first-child>svg]:size-4"
                    : itemStyle
                }
              >
                <ChoiceIcon kind={kind} item={item} />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {item.label}{" "}
                  {kind !== "action" && item.detail && (
                    <span className="block text-xs font-normal text-zinc-600 dark:text-zinc-300">
                      {item.detail}
                    </span>
                  )}
                </span>
                {item.id === active && (
                  <>
                    <Check size={15} aria-hidden="true" />
                    <span className="sr-only">Selected</span>
                  </>
                )}
              </Menu.Item>
            ))}
          </Menu.Group>
          {tools}
          {onRemove && (
            <Menu.Item
              className={itemStyle + " text-rose-700 dark:text-rose-300"}
              onSelect={onRemove}
            >
              <Trash2 size={15} aria-hidden="true" /> Remove step
            </Menu.Item>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

// The action column uses equal tracks, so its ports sit at the same fractions at every size.
function Wires({ links, reverse = false }: { links: State[]; reverse?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <div
      aria-hidden="true"
      className="relative self-stretch rtl:-scale-x-100 @max-[14rem]/flow:h-4 @max-[14rem]/flow:w-px @max-[14rem]/flow:justify-self-center @max-[14rem]/flow:bg-zinc-400"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        fill="none"
        className="absolute inset-0 size-full overflow-visible @max-[14rem]/flow:hidden"
      >
        {links.map((state, i) => {
          const slot = ((i + 0.5) * 100) / links.length;
          const from = reverse ? slot : 50,
            to = reverse ? 50 : slot;
          const d = `M0 ${from} C52 ${from}, 48 ${to}, 100 ${to}`;
          return (
            <g key={i} strokeLinecap="round">
              <path
                d={d}
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeWidth={state === "ready" ? 1.4 : 1.9}
                className={
                  state === "done"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : state === "failed"
                      ? "text-rose-600 dark:text-rose-400"
                      : state === "working"
                        ? "text-blue-400 dark:text-blue-500"
                        : "text-[#adb4bf] dark:text-[#666d7a]"
                }
              />
              {state === "working" && !reduced && (
                <motion.path
                  d={d}
                  stroke="currentColor"
                  strokeWidth={3}
                  vectorEffect="non-scaling-stroke"
                  className="text-blue-700 dark:text-blue-200"
                  initial={{ pathLength: 0.2, pathOffset: 0 }}
                  animate={{ pathLength: 0.2, pathOffset: 1.2 }}
                  transition={{ duration: 0.7, ease: "linear", repeat: Infinity }}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function WorkflowNode({
  step,
  status,
  options,
  pick,
  locked,
  move,
  remove,
}: {
  step: Step;
  status: State;
  options: readonly Choice[];
  pick: (id: string) => void;
  locked: boolean;
  move?: { up?: () => void; down?: () => void };
  remove?: () => void;
}) {
  const { kind, choice } = step;
  const branch = kind === "action";
  const reduced = useReducedMotion();
  const disabled = locked || (!remove && options.length < 2);
  const ring =
    status === "working"
      ? "border-blue-600 ring-[3px] ring-blue-500/15 dark:border-blue-400"
      : status === "failed"
        ? "border-rose-500 ring-[3px] ring-rose-500/10"
        : status === "done"
          ? "border-emerald-500 dark:border-emerald-600"
          : "border-[#d5d9df] enabled:hover:border-[#9299a6] data-[state=open]:border-blue-600 dark:border-[#484c55] dark:enabled:hover:border-zinc-400";
  const portInk =
    status === "done"
      ? "border-emerald-600"
      : status === "working"
        ? "border-blue-500"
        : "border-[#939ba8] dark:border-[#898f9b]";
  const fullLabel = `${roles[kind]} · ${choice.label}${choice.detail ? " " + choice.detail : ""}`;
  return (
    <Picker
      kind={kind}
      title={branch ? "Choose action" : roles[kind]}
      options={options}
      active={choice.id}
      pick={pick}
      onRemove={remove}
      tools={
        move && (
          <>
            <Menu.Separator className="my-1 h-px bg-zinc-200 dark:bg-zinc-600" />
            {move.up && (
              <Menu.Item onSelect={move.up} className={itemStyle}>
                <ArrowUp size={15} />
                Move up
              </Menu.Item>
            )}
            {move.down && (
              <Menu.Item onSelect={move.down} className={itemStyle}>
                <ArrowDown size={15} />
                Move down
              </Menu.Item>
            )}
          </>
        )
      }
    >
      <button
        type="button"
        title={fullLabel}
        aria-label={fullLabel}
        disabled={disabled}
        className={`group/step relative flex min-w-0 w-full items-center justify-start rounded-[11px] border bg-white text-start shadow-[0_1px_2px_#1821340b,0_3px_7px_-4px_#18213415] transition-[background-color,border-color,box-shadow] duration-150 ease-out enabled:hover:bg-[#fdfdff] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-blue-600 motion-reduce:transition-none disabled:cursor-default dark:bg-[#25282e] dark:enabled:hover:bg-[#2d3037] dark:focus-visible:outline-blue-300 ${ring} ${branch ? "min-h-9 gap-1 px-1 py-1 @max-[21rem]/flow:justify-center @max-[14rem]/flow:justify-start @max-[14rem]/flow:gap-2 @max-[14rem]/flow:px-2 @min-[23rem]/flow:gap-1.5 @min-[23rem]/flow:px-2" : "min-h-14 flex-col justify-center gap-1 px-px py-2 @max-[14rem]/flow:flex-row @max-[14rem]/flow:justify-start @max-[14rem]/flow:gap-2 @max-[14rem]/flow:px-2"} @min-[42rem]/flow:min-h-[60px] @min-[42rem]/flow:flex-row @min-[42rem]/flow:justify-start @min-[42rem]/flow:gap-2 @min-[42rem]/flow:px-2.5 @min-[42rem]/flow:py-2.5 @min-[48rem]/flow:min-h-[68px] @min-[48rem]/flow:gap-2.5 @min-[48rem]/flow:px-3`}
      >
        {kind !== "trigger" && (
          <span aria-hidden="true" className={port + " -start-1 " + portInk} />
        )}
        <span
          className={
            branch
              ? "[&>span]:size-6 [&_svg]:size-[15px] @max-[21rem]/flow:hidden @max-[14rem]/flow:block @min-[42rem]/flow:[&>span]:size-8 @min-[42rem]/flow:[&_svg]:size-[18px]"
              : "[&>span]:size-[26px] @min-[42rem]/flow:[&>span]:size-8"
          }
        >
          <ChoiceIcon kind={kind} item={choice} />
        </span>
        <span className="flex min-w-0 max-w-full flex-col gap-[3px] text-center @max-[14rem]/flow:text-start text-[0.75rem] [overflow-wrap:anywhere] @min-[42rem]/flow:text-start leading-[1.3] font-semibold tracking-[-.02em] @max-[23rem]/flow:text-[0.6875rem] @min-[42rem]/flow:text-[0.8125rem] @min-[48rem]/flow:text-sm">
          <span>{choice.label}</span>{" "}
          {choice.detail && (
            <span className="hidden text-xs leading-[1.35] font-normal tracking-normal text-zinc-600 @min-[42rem]/flow:block dark:text-zinc-300">
              {choice.detail}
            </span>
          )}
        </span>
        {!disabled && status === "ready" && (
          <ChevronDown
            aria-hidden="true"
            size={14}
            className="absolute end-2 top-2 hidden text-zinc-500 group-data-[state=open]/step:text-blue-600 @min-[49rem]/flow:block dark:text-zinc-400"
          />
        )}
        {kind !== "destination" && (
          <span aria-hidden="true" className={port + " -end-1 " + portInk} />
        )}
        {status !== "ready" && (
          <motion.span
            key={status}
            initial={reduced ? false : { opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            aria-hidden="true"
            className={`absolute -top-2 -end-1.5 grid size-[18px] place-items-center rounded-full text-white ring-2 ring-white dark:ring-[#25282e] ${status === "working" ? "bg-blue-600" : status === "failed" ? "bg-rose-600" : "bg-emerald-700"}`}
          >
            {status === "working" ? (
              <LoaderCircle size={13} className="motion-safe:animate-spin" />
            ) : status === "failed" ? (
              <CircleAlert size={13} />
            ) : (
              <Check size={12} strokeWidth={3} />
            )}
          </motion.span>
        )}
      </button>
    </Picker>
  );
}

export function AutomationBuilder({
  title = "Workflow",
  triggers,
  actions,
  destinations,
  combiners,
  defaultValue = {},
  onChange,
  className = "",
}: AutomationBuilderProps) {
  const [initial] = useState(defaultValue);
  const [edits, setEdits] = useState<{ items: AutomationRecipe[]; at: number }>({
    items: [],
    at: 0,
  });
  const [expanded, setExpanded] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const logId = useId();
  const focusAction = useRef<string | null>(null);
  const reduced = useReducedMotion();
  const selection = edits.items[edits.at] ?? initial;
  const trigger = triggers.find((item) => item.id === selection.trigger) ?? triggers[0];
  const output = destinations.find((item) => item.id === selection.destination) ?? destinations[0];
  const merges = combiners?.length ? combiners : [joinText];
  const combine = merges.find((item) => item.id === selection.combine) ?? merges[0];
  const ids = new Set([selection.action ?? actions[0]?.id, ...(selection.branches ?? [])]);
  const selected = Array.from(ids).flatMap((id) => actions.find((item) => item.id === id) ?? []);
  if (!selected.length && actions.length) selected.push(actions[0]);
  const parallel = selected.length > 1;
  const available = actions.filter((item) => !selected.includes(item));

  const input: Step = {
    key: "input",
    kind: "trigger",
    choice: trigger,
    execute: (_, signal) => trigger.run(signal),
  };
  const tasks: Step[] = selected.map((choice) => ({
    key: "action:" + choice.id,
    kind: "action",
    choice,
    execute: (values, signal) => choice.run(values.input, signal),
  }));
  const merge: Step = {
    key: "merge",
    kind: "combine",
    choice: combine,
    execute: (values, signal) =>
      combine.run(
        tasks.map(({ key, choice: { id, label } }) => ({ id, label, text: values[key] })),
        signal,
      ),
  };
  const last = parallel ? merge : tasks[0];
  const destination: Step = {
    key: "destination",
    kind: "destination",
    choice: output,
    execute: (values, signal) => output.run(values[last.key], signal),
  };
  const stages = [[input], tasks, ...(parallel ? [[merge]] : []), [destination]];
  const steps = stages.flat();
  const key = JSON.stringify(steps.map((s) => s.choice?.id));
  const { run, start, stop, state } = useExecution(key, stages);
  if (!trigger || !tasks.length || !output) return null;

  const busy = run?.phase === "running",
    failed = run?.phase === "error",
    complete = run?.phase === "done";
  const editedIds = selected.map((item) => item.id);
  // Keep the merge choice in history when a workflow temporarily has one action.
  const recipe: AutomationRecipe = {
    trigger: trigger.id,
    action: editedIds[0],
    branches: editedIds.slice(1),
    combine: combine.id,
    destination: output.id,
  };
  function notify(next: AutomationRecipe) {
    const { trigger, action, destination } = next;
    onChange?.(next.branches?.length ? next : { trigger, action, destination });
  }
  function edit(next: AutomationRecipe) {
    if (busy || JSON.stringify(next) === JSON.stringify(recipe)) return;
    const items = [...edits.items.slice(0, edits.at), recipe, next].slice(-30);
    setEdits({ items, at: items.length - 1 });
    notify(next);
  }
  function editTasks([action, ...branches]: string[]) {
    edit({ ...recipe, action, branches });
  }
  function move(from: number, to: number) {
    const next = [...editedIds];
    next.splice(to, 0, ...next.splice(from, 1));
    editTasks(next);
  }
  function travel(at: number) {
    const entry = edits.items[at];
    if (!entry || busy) return;
    setEdits({ ...edits, at });
    notify(entry);
  }
  const successCount = Object.keys(run?.values ?? {}).length;
  const status = runStatus(run, steps, trigger.preview);
  const text =
    run?.values.destination ?? run?.values[last.key] ?? run?.values.input ?? trigger.preview ?? "";
  const link = (source: Step, target: Step): State => {
    const from = state(source.key),
      to = state(target.key);
    if (to === "failed") return "failed";
    if (to === "done") return "done";
    if (from === "done" && to === "working") return "working";
    return "ready";
  };
  const art = parallel
    ? "grid-cols-[minmax(0,1fr)_6%_minmax(0,1.56fr)_6%_minmax(0,1fr)_5%_minmax(0,1fr)] @min-[36rem]/flow:grid-cols-[minmax(0,1fr)_7%_minmax(0,1.1fr)_7%_minmax(0,1fr)_5%_minmax(0,1fr)]"
    : "grid-cols-[minmax(0,1fr)_8%_minmax(0,1.2fr)_8%_minmax(0,1fr)]";

  return (
    <section
      aria-label="Automation builder"
      className={`@container/flow w-full max-w-[1040px] rounded-[16px] border border-[#dadddf] bg-white text-[#191c22] shadow-[0_1px_2px_#151d290a,0_12px_26px_-18px_#18243429] dark:border-[#3d4048] dark:bg-[#202226] dark:text-zinc-50 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2 px-2.5 py-2 @min-[32rem]/flow:px-4 @min-[32rem]/flow:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 @max-[14rem]/flow:basis-full">
          <Workflow
            size={18}
            className="hidden shrink-0 text-zinc-600 @min-[23rem]/flow:block dark:text-zinc-300"
            aria-hidden="true"
          />
          <strong className="min-w-0 text-[0.8125rem] leading-[1.3] font-semibold tracking-[-.025em] [overflow-wrap:anywhere] @min-[32rem]/flow:text-[0.9375rem]">
            {title.trim() || "Workflow"}
          </strong>
          <span className="ms-1 hidden shrink-0 border-s border-zinc-200 ps-3 text-xs text-zinc-600 tabular-nums @min-[38rem]/flow:inline-block dark:border-zinc-600 dark:text-zinc-300">
            {steps.length} steps
          </span>
        </div>
        <div className="hidden items-center gap-0.5 @min-[30rem]/flow:flex">
          <button
            type="button"
            title="Undo"
            aria-label="Undo edit"
            className={utility}
            onClick={() => travel(edits.at - 1)}
            aria-disabled={busy || edits.at === 0}
          >
            <Undo2 size={16} className="rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            title="Redo"
            aria-label="Redo edit"
            className={utility}
            onClick={() => travel(edits.at + 1)}
            aria-disabled={busy || edits.at >= edits.items.length - 1}
          >
            <Redo2 size={16} className="rtl:-scale-x-100" />
          </button>
        </div>
        <Picker
          title={available.length ? "Add a parallel action" : "All actions added"}
          kind="action"
          options={available}
          pick={(id) => editTasks([...editedIds, id])}
          tools={
            edits.items.length > 1 && (
              <>
                <Menu.Separator className="my-1 h-px bg-zinc-200 dark:bg-zinc-600" />
                {edits.at > 0 && (
                  <Menu.Item className={itemStyle} onSelect={() => travel(edits.at - 1)}>
                    <Undo2 size={15} />
                    Undo edit
                  </Menu.Item>
                )}
                {edits.at < edits.items.length - 1 && (
                  <Menu.Item className={itemStyle} onSelect={() => travel(edits.at + 1)}>
                    <Redo2 size={15} />
                    Redo edit
                  </Menu.Item>
                )}
              </>
            )
          }
        >
          <button
            type="button"
            ref={addButton}
            aria-label="Add step"
            title="Add step"
            disabled={busy || (!available.length && !edits.items.length)}
            className={
              buttonStyle +
              " h-8 min-w-8 border border-zinc-200 px-1.5 shadow-xs enabled:hover:bg-zinc-100 @min-[26rem]/flow:px-3 @min-[32rem]/flow:h-9 dark:border-zinc-600 dark:enabled:hover:bg-white/10"
            }
          >
            <Plus size={16} />
            <span className="hidden @min-[26rem]/flow:inline">Add step</span>
          </button>
        </Picker>
        <button
          type="button"
          onClick={() => (busy ? stop() : void start())}
          className={
            buttonStyle +
            " h-8 bg-[#264cd8] px-2.5 text-white shadow-[inset_0_1px_0_#ffffff35,0_1px_2px_#1f318640] hover:bg-[#1d3eba] @min-[32rem]/flow:h-9 @min-[32rem]/flow:px-3.5 dark:bg-[#3658db] dark:hover:bg-[#294acb]"
          }
        >
          {busy ? (
            <Square size={11} fill="currentColor" />
          ) : failed || complete ? (
            <RotateCcw size={14} />
          ) : (
            <Play size={12} fill="currentColor" />
          )}
          {busy ? "Stop" : failed ? "Retry step" : complete ? "Run again" : "Test run"}
        </button>
      </div>

      <div
        className={`grid items-center @max-[14rem]/flow:grid-cols-[minmax(0,1fr)] border-y border-[#e3e5e9] bg-[#f8f9fb] bg-[radial-gradient(#d8dce4_.85px,transparent_1px)] bg-size-[16px_16px] bg-center px-[2.5%] py-3 @min-[29rem]/flow:px-[3.4%] @min-[32rem]/flow:py-5 @min-[44rem]/flow:py-6 dark:border-white/10 dark:bg-[#191b20] dark:bg-[radial-gradient(#363940_.85px,transparent_1px)] ${art}`}
      >
        <WorkflowNode
          step={input}
          options={triggers}
          status={state(input.key)}
          locked={busy}
          pick={(id) => edit({ ...recipe, trigger: id })}
        />
        <Wires links={tasks.map((t) => link(input, t))} />
        <div className="grid min-w-0 auto-rows-fr">
          {tasks.map((step, i) => (
            <motion.div
              key={step.key}
              layout={reduced ? false : "position"}
              transition={{ layout: { duration: 0.23, ease: [0.22, 0.78, 0.26, 1] } }}
              ref={(node) => {
                if (node && focusAction.current === step.choice.id) {
                  node.querySelector("button")?.focus({ preventScroll: true });
                  focusAction.current = null;
                }
              }}
              className="flex min-w-0 items-center py-1.5 @min-[42rem]/flow:py-2"
            >
              <WorkflowNode
                step={step}
                options={actions.filter(
                  (option) => option.id === step.choice.id || available.includes(option),
                )}
                status={state(step.key)}
                locked={busy}
                pick={(id) => {
                  if (id !== step.choice.id) {
                    focusAction.current = id;
                    editTasks(editedIds.map((v, n) => (i === n ? id : v)));
                  }
                }}
                move={
                  parallel
                    ? {
                        up: i ? () => move(i, i - 1) : undefined,
                        down: i + 1 < tasks.length ? () => move(i, i + 1) : undefined,
                      }
                    : undefined
                }
                remove={
                  parallel
                    ? () => {
                        editTasks(editedIds.filter((_, n) => n !== i));
                        addButton.current?.focus({ preventScroll: true });
                      }
                    : undefined
                }
              />
            </motion.div>
          ))}
        </div>
        <Wires reverse links={tasks.map((t) => link(t, parallel ? merge : destination))} />
        {parallel && (
          <>
            <WorkflowNode
              step={merge}
              options={merges}
              status={state(merge.key)}
              locked={busy}
              pick={(id) => edit({ ...recipe, combine: id })}
            />
            <Wires links={[link(merge, destination)]} />
          </>
        )}
        <WorkflowNode
          step={destination}
          options={destinations}
          status={state(destination.key)}
          locked={busy}
          pick={(id) => edit({ ...recipe, destination: id })}
        />
      </div>

      <div className="flex min-w-0 items-center gap-2 px-2.5 py-2 @max-[14rem]/flow:flex-wrap @min-[32rem]/flow:px-4 @min-[32rem]/flow:py-2.5">
        <span
          role="status"
          className={`flex shrink-0 items-center gap-1.5 text-xs font-medium ${complete ? "text-emerald-700 dark:text-emerald-300" : failed ? "text-rose-700 dark:text-rose-300" : "text-zinc-600 dark:text-zinc-300"}`}
        >
          {busy ? (
            <LoaderCircle aria-hidden="true" size={15} className="motion-safe:animate-spin" />
          ) : complete ? (
            <Check size={15} />
          ) : failed ? (
            <CircleAlert size={15} />
          ) : (
            <Terminal size={15} />
          )}
          <span className="sr-only @min-[32rem]/flow:not-sr-only">{status}</span>
          {complete && <span className="sr-only">. {text}</span>}
        </span>
        {run && (
          <span aria-hidden="true" className="text-xs tabular-nums @min-[32rem]/flow:hidden">
            {successCount}/{steps.length}
          </span>
        )}
        <p
          title={text}
          className="min-w-0 flex-1 text-[0.8125rem] @max-[32rem]/flow:line-clamp-2 @max-[32rem]/flow:text-xs @max-[32rem]/flow:[overflow-wrap:anywhere] @min-[32rem]/flow:truncate @max-[14rem]/flow:order-last @max-[14rem]/flow:basis-full leading-[1.45] text-zinc-700 @min-[32rem]/flow:ms-1 @min-[32rem]/flow:border-s @min-[32rem]/flow:border-zinc-200 @min-[32rem]/flow:ps-3 dark:text-zinc-200 dark:@min-[32rem]/flow:border-zinc-600"
        >
          {text}
        </p>
        <button
          type="button"
          className={
            buttonStyle +
            " min-h-8 px-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10"
          }
          aria-expanded={expanded}
          aria-controls={logId}
          aria-label="Run log"
          title="Run log"
          onClick={() => setExpanded(!expanded)}
        >
          <ListTree size={15} />
          <span className="hidden @min-[27rem]/flow:inline">Run log</span>
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>
      <ol
        id={logId}
        tabIndex={0}
        hidden={!expanded}
        aria-label="Run log"
        className="max-h-72 overflow-y-auto overscroll-contain focus-visible:-outline-offset-4! border-t border-zinc-200 px-4 py-1 text-[0.8125rem] dark:border-zinc-700"
      >
        {steps.map((step, i) => {
          const phase = state(step.key);
          const value = run?.values[step.key] ?? (step === input ? trigger.preview : null);
          return (
            <li
              key={step.key}
              className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-zinc-100 py-2.5 last:border-0 dark:border-zinc-700"
            >
              <span className="text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                {String(i + 1).padStart(2, "0")}
              </span>
              <strong className="w-24 font-medium [overflow-wrap:anywhere]">
                {step.choice.label}
              </strong>
              <span className="w-16 text-xs text-zinc-600 dark:text-zinc-300">
                {phase === "done"
                  ? "Done"
                  : phase === "failed"
                    ? "Failed"
                    : phase === "working"
                      ? "Running"
                      : run?.phase === "stopped"
                        ? "Stopped"
                        : "Waiting"}
              </span>
              <span className="min-w-0 flex-1 basis-[215px] whitespace-pre-wrap text-zinc-600 [overflow-wrap:anywhere] dark:text-zinc-300">
                {phase === "failed" ? "Select Retry step to try again." : value}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
