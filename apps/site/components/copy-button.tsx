"use client";

import { Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function useCopy(label: string) {
  const [copied, setCopied] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selection = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy(text: string) {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      timer.current = setTimeout(() => setCopied(undefined), 1800);
    } catch {
      setCopied(undefined);
      if (!dialog.current || !selection.current) return;
      selection.current.value = text;
      dialog.current.showModal();
      selection.current.focus();
      selection.current.select();
    }
  }
  return {
    trigger,
    copied,
    copy,
    fallback: (
      <dialog
        ref={dialog}
        aria-label={label}
        className="manual-copy"
        onClose={() => trigger.current?.focus({ preventScroll: true })}
      >
        <div>
          <strong>{label}</strong>
          <button
            type="button"
            className="icon-button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X size={16} />
          </button>
        </div>
        <span>Clipboard access is unavailable. Copy the selected text manually.</span>
        <textarea
          aria-label="Selected text"
          readOnly
          ref={selection}
          onFocus={(e) => e.currentTarget.select()}
        />
      </dialog>
    ),
  };
}

export function CopyButton({
  text,
  label = "Copy",
  iconOnly = false,
}: {
  text: string;
  label?: string;
  iconOnly?: boolean;
}) {
  const { trigger, copied, copy, fallback } = useCopy(label);
  const title = copied === text ? "Copied" : label;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="copy-button"
        title={title}
        onClick={() => copy(text)}
        aria-label={title}
      >
        {copied === text ? <Check size={15} /> : <Copy size={15} />}
        <span role="status" className={iconOnly ? "sr-only" : undefined}>
          {title}
        </span>
      </button>
      {fallback}
    </>
  );
}
