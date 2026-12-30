"use client";

import { AgentSchedule, type Weekday } from "@ordinary/registry/agent-schedule";

const sets: Record<string, readonly Weekday[]> = {
  Weekdays: [1, 2, 3, 4, 5],
  Fridays: [5],
  Weekends: [6, 0],
  "Every day": [1, 2, 3, 4, 5, 6, 0],
};

export function Preview({
  title,
  initialMinute,
  repeat,
  enabled,
}: {
  title: string;
  initialMinute: number;
  repeat: string;
  enabled: boolean;
}) {
  return (
    <AgentSchedule
      title={title.trim() || "Morning brief"}
      defaultValue={{ minute: initialMinute, days: sets[repeat] ?? sets.Weekdays, enabled }}
    />
  );
}
