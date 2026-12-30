"use client";

import { VoiceTranscript } from "@ordinary/registry/voice-transcript";

const waveform = [
  0.11, 0.26, 0.62, 0.89, 0.67, 0.73, 0.41, 0.17, 0.08, 0.12, 0.33, 0.26, 0.62, 0.85, 0.99, 0.71,
  0.42, 0.2, 0.09, 0.15, 0.38, 0.72, 0.91, 0.36, 0.23, 0.09, 0.12, 0.28, 0.55, 0.81, 0.64, 0.89,
  0.4, 0.15, 0.07, 0.23, 0.42, 0.25, 0.34, 0.17, 0.07, 0.21, 0.4, 0.68, 0.88, 0.62, 0.45, 0.69,
  0.25, 0.21, 0.08, 0.18, 0.32, 0.55, 0.26, 0.68, 0.92, 0.38, 0.21, 0.09,
];

export function Preview({
  reply,
  autoPlay,
  loop,
  label,
}: {
  reply: boolean;
  autoPlay: boolean;
  loop: boolean;
  label: string;
}) {
  const text = reply
    ? "I found three decisions and two open questions in your notes."
    : "Turn these meeting notes into a short brief for the design team.";
  const times = [0, 0.51, 0.93, 1.61, 2.28, 2.85, 3.18, 3.61, 4.12, 4.46, 4.87, 5.48];
  const words = text.split(" ").map((word, i) => ({ text: word, start: times[i] }));
  return (
    <VoiceTranscript
      words={words}
      label={label.trim() || "Transcript"}
      samples={waveform}
      duration={6.3}
      autoPlay={autoPlay}
      loop={loop}
    />
  );
}
