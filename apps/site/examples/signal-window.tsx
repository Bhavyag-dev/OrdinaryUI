"use client";

import { SignalWindow } from "@ordinary/registry/signal-window";

const signals = [0, 1].map((mode) =>
  Array.from({ length: 384 }, (_, i) => {
    const pulse = mode ? Math.exp(-(i % 48) / 13) : Math.abs(Math.sin(i * 0.032)) ** 1.3;
    return Math.sin(i * 0.92) * (0.085 + 0.9 * pulse) * (0.72 + 0.28 * Math.cos(i * 0.52));
  }),
);

export function Preview({
  pulses,
  label,
  duration,
}: {
  pulses: boolean;
  label: string;
  duration: number;
}) {
  return (
    <SignalWindow samples={signals[pulses ? 1 : 0]} label={label || "Signal"} duration={duration} />
  );
}
