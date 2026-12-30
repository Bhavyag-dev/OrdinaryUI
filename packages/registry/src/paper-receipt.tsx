"use client";

import { useId, useState } from "react";
import { ChevronDown, Download } from "lucide-react";

export type ReceiptLine = {
  label: string;
  /** Integer price in the currency's minor units. */
  amount: number;
  quantity?: number;
};

export interface PaperReceiptProps {
  merchant: string;
  reference: string;
  items: readonly ReceiptLine[];
  currency?: string;
  locale?: string;
  defaultOpen?: boolean;
  className?: string;
}

export function PaperReceipt({
  merchant,
  reference,
  items,
  currency = "USD",
  locale = "en-US",
  defaultOpen = false,
  className = "",
}: PaperReceiptProps) {
  const [open, setOpen] = useState(defaultOpen);
  const details = useId();
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const decimals = format.resolvedOptions().maximumFractionDigits ?? 2;
  const money = (minor: bigint) => {
    const scale = BigInt(10 ** decimals);
    const absolute = minor < BigInt(0) ? -minor : minor;
    // Keep cents exact even when totals exceed floating point precision.
    const whole = absolute / scale;
    const wholeWithSign = minor < BigInt(0) ? (whole === BigInt(0) ? -0 : -whole) : whole;
    const cents = new Intl.NumberFormat(locale, {
      minimumIntegerDigits: Math.max(1, decimals),
      useGrouping: false,
    }).format(absolute % scale);
    return format
      .formatToParts(wholeWithSign)
      .map((part) => (part.type === "fraction" ? cents : part.value))
      .join("");
  };
  const lines = items.map(({ label, amount, quantity = 1 }) => {
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(quantity) || quantity < 1)
      throw new RangeError("Supply a safe integer amount and a positive integer quantity.");
    return {
      label: quantity === 1 ? label : `${quantity} × ${label}`,
      total: BigInt(amount) * BigInt(quantity),
    };
  });
  const expanded = open && lines.length > 0;
  const total = lines.reduce((sum, line) => sum + line.total, BigInt(0));
  function download() {
    const text = [
      merchant,
      reference,
      "",
      ...lines.map((line) => line.label + "\t" + money(line.total)),
      "",
      "Total\t" + money(total),
      "",
    ].join("\n");
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.href = url;
    link.download =
      (reference.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-|-$/g, "") || "receipt") + ".txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // A tiny perforation along both edges, drawn without an image asset.
  const edge =
    "conic-gradient(from 135deg at 50% 0,black 90deg,transparent 0) 0 0/10px 5px repeat-x,linear-gradient(black,black) 0 5px/100% calc(100% - 10px) no-repeat,conic-gradient(from -45deg at 50% 100%,black 90deg,transparent 0) 0 100%/10px 5px repeat-x";
  return (
    <section
      aria-label="Receipt"
      className={`w-full max-w-[236px] drop-shadow-[0_3px_4px_#0000001c] dark:drop-shadow-[0_3px_5px_#0006] ${className}`}
    >
      <div
        style={{ mask: edge }}
        className="bg-[#fffefa] px-5 py-5 font-mono text-[11px] leading-[1.45] text-stone-900 tabular-nums dark:bg-stone-800 dark:text-stone-100"
      >
        <h3 className="text-center text-[15px] font-bold tracking-[-.05em] uppercase [overflow-wrap:anywhere]">
          {merchant}
        </h3>
        <p className="mt-0.5 text-center text-[10px] tracking-[.06em] text-stone-600 uppercase [overflow-wrap:anywhere] dark:text-stone-300">
          {reference}
        </p>
        <button
          type="button"
          className="mt-3 flex min-h-8 w-full items-center justify-between gap-2 border-y border-dashed border-current/40 py-1.5 text-left font-semibold disabled:opacity-70"
          aria-expanded={expanded}
          aria-controls={details}
          disabled={!items.length}
          onClick={() => setOpen(!open)}
        >
          {items.length
            ? open
              ? "Hide details"
              : `View ${items.length} ${items.length === 1 ? "item" : "items"}`
            : "No items"}
          {items.length > 0 && (
            <ChevronDown
              size={13}
              className={`motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out ${open ? "rotate-180" : ""}`}
            />
          )}
        </button>
        <div
          id={details}
          aria-hidden={!expanded}
          className={`grid motion-safe:transition-[grid-template-rows] motion-safe:ease-[cubic-bezier(0.2,0,0,1)] ${expanded ? "grid-rows-[1fr] motion-safe:duration-[230ms]" : "grid-rows-[0fr] motion-safe:delay-75 motion-safe:duration-150"}`}
        >
          <div className="min-h-0 overflow-hidden">
            <ul
              className={`space-y-1 border-b border-dashed border-current/40 py-2 motion-safe:transition-opacity motion-safe:ease-out ${expanded ? "opacity-100 motion-safe:delay-100 motion-safe:duration-[130ms]" : "opacity-0 motion-safe:duration-75"}`}
            >
              {lines.map((line, i) => (
                <li
                  className="flex items-baseline justify-between gap-3 [overflow-wrap:anywhere]"
                  key={i}
                >
                  <span>{line.label}</span>
                  <span>{money(line.total)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-2 text-[15px] font-bold tracking-tight">
          <span>Total</span>
          <span className="text-right [overflow-wrap:anywhere]">{money(total)}</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="h-6 max-w-[128px] flex-1 overflow-hidden text-current"
            style={{
              background:
                "repeating-linear-gradient(to right,currentColor 0 2px,transparent 2px 4px,currentColor 4px 5px,transparent 5px 6px,currentColor 6px 9px,transparent 9px 11px,currentColor 11px 12px,transparent 12px 15px,currentColor 15px 17px,transparent 17px 18px,currentColor 18px 19px,transparent 19px 22px)",
            }}
          />
          <button
            type="button"
            onClick={download}
            aria-label="Download text receipt as TXT"
            title="Download text receipt"
            className="flex min-h-7 items-center gap-1 text-[11px] font-semibold underline-offset-2 hover:underline motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-[.96]"
          >
            <Download size={13} /> TXT
          </button>
        </div>
      </div>
    </section>
  );
}
