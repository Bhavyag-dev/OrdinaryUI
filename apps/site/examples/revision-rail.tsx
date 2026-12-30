"use client";

import { RevisionRail } from "@ordinary/registry/revision-rail";

const prints = [
  { paper: "#d7ceba", ink: "#302a21", name: "Paper" },
  { paper: "#a8bad6", ink: "#192f63", name: "Cobalt" },
  { paper: "#484f36", ink: "#e9ecbc", name: "Moss" },
  { paper: "#ef6934", ink: "#251c16", name: "Persimmon" },
];

function Print({ index, small = false }: { index: number; small?: boolean }) {
  const { paper, ink, name } = prints[index];
  return (
    <svg
      viewBox={small ? "142 2 124 108" : "0 0 280 112"}
      preserveAspectRatio={small ? "xMidYMid slice" : "xMidYMid meet"}
      className={small ? "block h-8 w-full" : "block w-full"}
      style={{ background: paper, color: ink }}
      role="img"
      aria-label={name + " exhibition poster"}
    >
      <g fill="currentColor">
        <text
          x="13"
          y="42"
          fontFamily="Arial, sans-serif"
          fontWeight="700"
          letterSpacing="-2.8"
          fontSize="38"
        >
          Form
        </text>
        <text x="15" y="59" fontSize="8" fontFamily="monospace" letterSpacing="1.5">
          STUDIES / 0{index + 1}
        </text>
        <path d="M15 87h66v1H15z" />
        <text x="15" y="101" fontSize="8" fontFamily="monospace" letterSpacing=".65">
          PRINT SERIES
        </text>
      </g>
      <g
        transform="translate(205 56)"
        stroke="currentColor"
        strokeWidth={small ? 2.2 : 1.9}
        fill="none"
      >
        {Array.from({ length: 22 }, (_, j) => {
          const t = j / 21;
          return (
            <ellipse
              key={j}
              rx={48 - index * 1.4}
              ry={14 + (8 * index) / 3}
              transform={`translate(${(t - 0.5) * 55} 0) rotate(${-35 + index * 27 + t * (130 - index * 60)})`}
            />
          );
        })}
      </g>
    </svg>
  );
}

export function Preview({ initialId, count }: { initialId: string; count: number }) {
  const versions = prints.slice(-count).map(({ name }, i) => {
    const index = prints.length - count + i;
    return {
      id: name,
      label: "0" + (index + 1) + " · " + name,
      preview: <Print index={index} />,
      thumbnail: <Print index={index} small />,
    };
  });
  return <RevisionRail revisions={versions} initialId={initialId} />;
}
