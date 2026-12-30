"use client";

import { OverlapClock } from "@ordinary/registry/overlap-clock";

const officeHours = [
  { label: "New York", timeZone: "America/New_York" },
  { label: "London", timeZone: "Europe/London" },
  { label: "Berlin", timeZone: "Europe/Berlin" },
];
const distributed = [
  { label: "San Francisco", timeZone: "America/Los_Angeles" },
  { label: "Mumbai", timeZone: "Asia/Kolkata" },
  { label: "Tokyo", timeZone: "Asia/Tokyo" },
];

export function Preview({
  globalTeam,
  date,
  initialMinute,
}: {
  globalTeam: boolean;
  date: string;
  initialMinute: number;
}) {
  return (
    <OverlapClock
      date={date}
      zones={globalTeam ? distributed : officeHours}
      initialMinute={initialMinute}
    />
  );
}
