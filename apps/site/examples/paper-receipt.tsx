"use client";

import { PaperReceipt } from "@ordinary/registry/paper-receipt";

const receipt = [
  { label: "Art print", amount: 1800 },
  { label: "Postcard", amount: 250, quantity: 2 },
  { label: "Envelope", amount: 150 },
];

export function Preview({
  merchant,
  currency,
  open,
}: {
  merchant: string;
  currency: string;
  open: boolean;
}) {
  return (
    <PaperReceipt
      merchant={merchant || "Receipt"}
      currency={currency}
      items={receipt}
      reference="No. 0148"
      defaultOpen={open}
    />
  );
}
