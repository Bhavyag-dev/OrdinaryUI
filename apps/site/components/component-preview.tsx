"use client";

import Link from "next/link";
import { useId, useState, useEffect, useRef } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Maximize2, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { Item, Slug } from "@ordinary/registry/catalog";
import { AiActions } from "./ai-actions";
import { PreviewButton } from "./demo-preview";
import { demos, type Field, type Values } from "./example";
import { CopyButton } from "./copy-button";
import { ThemeToggle } from "./theme-toggle";
import { usePageQuery } from "./use-page-query";

function readValue(field: Field, raw: string | null, original: Values[string]) {
  if (raw === null) return original;
  switch (field.type) {
    case "checkbox":
      return raw === "true" || raw === "false" ? raw === "true" : original;
    case "text":
      return raw.slice(0, field.length);
    case "select":
      return field.options.includes(raw) ? raw : original;
    case "sequence": {
      const steps = raw.split(",");
      return steps.length <= field.options.length &&
        new Set(steps).size === steps.length &&
        steps.every((step) => field.options.includes(step))
        ? raw
        : original;
    }
    case "range": {
      const n = Number(raw);
      if (!Number.isFinite(n)) return original;
      return Math.min(
        field.max,
        Math.max(field.min, field.min + Math.round((n - field.min) / field.step) * field.step),
      );
    }
    case "date": {
      const dt = Date.parse(raw + "T00:00:00.000Z");
      return /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
        !raw.startsWith("0000") &&
        Number.isFinite(dt) &&
        new Date(dt).toISOString().startsWith(raw)
        ? raw
        : original;
    }
  }
}

function usePreview(slug: Slug) {
  const [params, update] = usePageQuery();
  const [resetKey, reset] = useState(0);
  const [canvas, setCanvas] = useState<{ initial: string; current: string }>();
  const { variants, controls, render } = demos[slug];
  const variant = Math.max(
    0,
    variants.findIndex((v) => v.label === params.get("variant")),
  );
  const fields = controls(variant);
  const defaults = variants[variant].props;
  const props: Values = { ...defaults };
  for (const field of fields) {
    props[field.key] = readValue(field, params.get(field.key), defaults[field.key]);
  }
  function queryFor(values: Values) {
    const selection = new URLSearchParams();
    if (variant) selection.set("variant", variants[variant].label);
    for (const { key } of fields) {
      if (values[key] !== defaults[key]) selection.set(key, String(values[key]));
    }
    return selection.size ? "?" + selection.toString() : "";
  }
  const query = queryFor(props);
  // Edits made inside the demo update share links without discarding focus or undo history.
  const initial = canvas?.current === query ? canvas.initial : query;
  function editCanvas(values: Values) {
    setCanvas({ initial, current: queryFor({ ...props, ...values }) });
    update(
      Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
          key,
          value === defaults[key] ? undefined : String(value),
        ]),
      ),
    );
  }
  function preset(next: number) {
    setCanvas(undefined);
    reset((n) => n + 1);
    const clear = Object.fromEntries(
      variants.flatMap((_, i) => controls(i).map((f) => [f.key, undefined])),
    );
    update({ ...clear, variant: next ? variants[next].label : undefined });
  }
  function edit(key: string, value: string) {
    if (canvas) {
      setCanvas(undefined);
      reset((n) => n + 1);
    }
    update({ [key]: value === String(variants[variant].props[key]) ? undefined : value });
  }
  // Recreate samples with initial-only props, while preserving the pose of a live sculpture.
  const key = resetKey + "-" + (slug === "dither-form" ? String(variant) : initial);
  const stage = (
    <div className="stage" key={key}>
      {render(props, editCanvas)}
    </div>
  );
  const choices = (
    <div className="variant-controls" role="group" aria-label="Example variant">
      {variants.map(({ label }, i) => (
        <button type="button" key={label} aria-pressed={variant === i} onClick={() => preset(i)}>
          {label}
        </button>
      ))}
    </div>
  );
  return {
    stage,
    choices,
    fields,
    props,
    edit,
    query,
    restart: () => reset((n) => n + 1),
    reset: () => preset(0),
  };
}

function FieldControl({
  field,
  value,
  edit,
}: {
  field: Field;
  value: Values[string];
  edit: (key: string, value: string) => void;
}) {
  const id = useId();
  const { key, label, type } = field;
  const set = (v: string) => edit(key, v);
  // Ordered steps have their own controls on the workflow canvas.
  if (type === "sequence") return null;
  if (type === "checkbox")
    return (
      <label className="check-control">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => set(String(e.currentTarget.checked))}
        />
        {label}
      </label>
    );
  const formatted =
    key === "initialMinute"
      ? new Date(Number(value) * 60000).toISOString().slice(11, 16)
      : String(value) + (type === "range" ? (field.unit ?? "") : "");
  return (
    <div className="preview-field">
      <label htmlFor={id}>
        {label}
        {type === "range" && <span>{formatted}</span>}
      </label>
      {type === "select" ? (
        <select id={id} value={String(value)} onChange={(e) => set(e.currentTarget.value)}>
          {field.options.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      ) : type === "range" ? (
        <input
          id={id}
          type="range"
          min={field.min}
          max={field.max}
          step={field.step}
          value={Number(value)}
          aria-valuetext={formatted}
          onChange={(e) => set(e.currentTarget.value)}
        />
      ) : (
        <input
          id={id}
          type={type}
          maxLength={type === "text" ? field.length : undefined}
          value={String(value)}
          onChange={(e) => set(e.currentTarget.value)}
        />
      )}
    </div>
  );
}

function exampleCode(source: string, props: Values) {
  const values = Object.entries(props)
    .map(([name, value]) => "      " + name + "={" + JSON.stringify(value) + "}")
    .join("\n");
  return (
    source.trimEnd() +
    "\n\nexport default function Example() {\n  return (\n    <Preview\n" +
    values +
    "\n    />\n  );\n}\n"
  );
}

export function ComponentPreview({
  item,
  example,
  source,
  children,
}: {
  item: Item;
  example: string;
  source: string;
  children: React.ReactNode;
}) {
  const { slug } = item;
  const preview = usePreview(slug);
  const configured = exampleCode(example, preview.props);
  const [custom, setCustom] = useState(false);
  const [tab, setTab] = useState("preview");
  const id = useId();
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (custom && tab === "preview") {
      controls.current?.scrollIntoView({ block: "nearest" });
    }
  }, [custom, tab]);
  return (
    <Tabs.Root value={tab} onValueChange={setTab} className="component-preview">
      <div className="preview-toolbar">
        <Tabs.List aria-label="Component view">
          <Tabs.Trigger value="preview">Preview</Tabs.Trigger>
          <Tabs.Trigger value="code">Code</Tabs.Trigger>
        </Tabs.List>
        <div className="preview-actions">
          <PreviewButton item={item} label className="customize-button" />
          <button
            type="button"
            aria-label="Customize"
            title="Customize"
            className="icon-button customize-button"
            aria-expanded={custom && tab === "preview"}
            aria-controls={id}
            onClick={() => {
              setTab("preview");
              setCustom(tab !== "preview" || !custom);
            }}
          >
            <SlidersHorizontal size={15} />
            <span>Customize</span>
          </button>
          <button
            type="button"
            aria-label="Reset preview"
            title="Reset preview"
            className="icon-button"
            onClick={() => {
              setTab("preview");
              preview.reset();
            }}
          >
            <RotateCcw size={16} />
          </button>
          <Link
            href={`/demo/${slug}${preview.query}`}
            aria-label="Open standalone demo"
            className="icon-button"
            title="Open standalone demo"
          >
            <Maximize2 size={16} />
          </Link>
        </div>
        <AiActions item={item} source={source} example={configured} settings={preview.props} />
      </div>
      <Tabs.Content value="preview" forceMount className="preview-pane">
        {preview.stage}
        {preview.choices}
        <div className="preview-options" hidden={!custom} id={id} ref={controls}>
          <div className="field-group">
            {preview.fields.map((field) => (
              <FieldControl
                key={field.key}
                field={field}
                value={preview.props[field.key]}
                edit={preview.edit}
              />
            ))}
          </div>
          <div className="custom-footer">
            <span>Copy this setup after installing the component.</span>
            <CopyButton text={configured} label="Copy customized example" />
          </div>
        </div>
      </Tabs.Content>
      <Tabs.Content value="code">{children}</Tabs.Content>
    </Tabs.Root>
  );
}

export function Demo({ slug, name }: { slug: Slug; name: string }) {
  const preview = usePreview(slug);
  const [clean, setClean] = useState(false);
  return (
    <main
      className="demo"
      id="main"
      onKeyDown={(e) => {
        if (e.key === "Escape" && clean && !e.defaultPrevented) setClean(false);
      }}
    >
      <h1 className="sr-only">{name} demo</h1>
      {preview.stage}
      {!clean && (
        <>
          <nav aria-label="Demo controls">
            <Link href={`/components/${slug}${preview.query}`}>{name}</Link>
            <button
              type="button"
              aria-label="Reset demo"
              title="Reset demo"
              className="icon-button"
              onClick={preview.restart}
            >
              <RotateCcw size={16} />
            </button>
            <ThemeToggle />
          </nav>
          {preview.choices}
        </>
      )}
      <button
        type="button"
        className={`clean-mode ${clean ? "clean-active" : ""}`}
        onClick={() => setClean(!clean)}
      >
        {clean ? "Show controls" : "Hide controls"}
      </button>
    </main>
  );
}
