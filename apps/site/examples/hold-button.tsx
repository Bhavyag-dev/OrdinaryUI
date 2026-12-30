"use client";

import { HoldButton } from "@ordinary/registry/hold-button";

export function Preview({
  action,
  duration,
  disabled,
}: {
  action: string;
  duration: number;
  disabled: boolean;
}) {
  return (
    <HoldButton
      action={action.trim() || "confirm"}
      duration={duration}
      disabled={disabled}
      onConfirm={() => new Promise<void>((resolve) => setTimeout(resolve, 450))}
    />
  );
}
