"use client";

import { MechanicalDial } from "@ordinary/registry/mechanical-dial";

export function Preview({
  label,
  value,
  unit,
  min,
  max,
  step,
  disabled,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
}) {
  return (
    <MechanicalDial
      label={label || "Level"}
      defaultValue={value}
      min={min}
      max={max}
      step={step}
      unit={unit}
      disabled={disabled}
    />
  );
}
