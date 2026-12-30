export const collections = ["AI", "Buttons", "Review", "Time", "Media", "Backgrounds"] as const;
export type Collection = (typeof collections)[number];

const previousCollections: Record<string, Collection> = {
  intelligence: "AI",
  essentials: "Buttons",
  patterns: "Review",
  lab: "Media",
};

export function findCollection(value: string | null) {
  const key = value?.toLowerCase() ?? "";
  return (
    collections.find((name) => name.toLowerCase() === key) ??
    (Object.hasOwn(previousCollections, key) ? previousCollections[key] : undefined)
  );
}

export interface CatalogEntry {
  slug: string;
  name: string;
  collection: Exclude<Collection, "Backgrounds">;
  description: string;
  keywords: string;
  dependencies: string[];
  extension: "jsx" | "tsx";
}

export const catalog = [
  {
    slug: "workflow-router",
    extension: "tsx",
    name: "Workflow Router",
    collection: "AI",
    description:
      "Send a sample message through a classifier and follow its path to one of two destinations.",
    keywords:
      "AI automation workflow flowchart branch switch trigger nodes inbox triage classify routing decision agent",
    dependencies: ["lucide-react", "motion"],
  },
  {
    slug: "context-chat",
    extension: "tsx",
    name: "Context Chat",
    collection: "AI",
    description:
      "Ask questions about a note, stream the answer and switch sources without losing a draft.",
    keywords:
      "AI chatbox chat bot chatbot messages prompt composer thread assistant text stream input conversation RAG files document sources",
    dependencies: ["lucide-react", "motion"],
  },
  {
    slug: "agent-schedule",
    extension: "tsx",
    name: "Agent Schedule",
    collection: "AI",
    description:
      "Pick the days and time for a recurring task, watch the sky change and copy its UTC cron expression.",
    keywords:
      "AI workflow automation recurring schedule scheduler trigger task digest brief report repeat weekly timer cron job agent",
    dependencies: ["lucide-react", "motion"],
  },
  {
    slug: "automation-builder",
    extension: "tsx",
    name: "Automation Builder",
    collection: "AI",
    description:
      "Run AI actions in parallel, merge the results and retry only the steps that failed.",
    keywords:
      "AI workflow pipeline automation builder agent recipe tool chain sequence trigger input output extract task integrations steps parallel merge editor retry",
    dependencies: ["lucide-react", "motion", "@radix-ui/react-dropdown-menu"],
  },
  {
    slug: "voice-transcript",
    extension: "tsx",
    name: "Voice Transcript",
    collection: "AI",
    description:
      "Follow a voice prompt word by word, jump to a phrase on the waveform and copy the transcript.",
    keywords:
      "calm animation AI voice transcribe captions dictation speech note playback audio microphone waveform prompt transcript timestamp",
    dependencies: ["lucide-react"],
  },
  {
    slug: "prompt-blend",
    extension: "jsx",
    name: "Prompt Blend",
    collection: "AI",
    description:
      "Balance two directions for a prompt with one slider. The two weights always add up to 100%.",
    keywords:
      "calm animation AI mix style instructions temperature creative precise weight crossfade ratio range control model",
    dependencies: ["lucide-react"],
  },
  {
    slug: "citation-tabs",
    extension: "tsx",
    name: "Citation Tabs",
    collection: "AI",
    description:
      "Check the sources behind an answer without losing your place in the conversation.",
    keywords:
      "calm animation AI references quote evidence source footnote document citations research excerpts tabs link",
    dependencies: ["lucide-react"],
  },
  {
    slug: "agent-trace",
    extension: "tsx",
    name: "Agent Trace",
    collection: "AI",
    description: "Inspect a run step by step and retry the failed operation in place.",
    keywords:
      "log timeline tools agent run reasoning process output error retry steps status execution",
    dependencies: ["lucide-react"],
  },
  {
    slug: "context-budget",
    extension: "tsx",
    name: "Context Budget",
    collection: "AI",
    description: "Fit selected sources into a token limit while keeping required context intact.",
    keywords: "AI model memory token meter limit attachments LLM",
    dependencies: ["lucide-react"],
  },
  {
    slug: "prompt-builder",
    extension: "tsx",
    name: "Prompt Builder",
    collection: "AI",
    description:
      "Turn a reusable prompt into a sentence with editable choices, then copy the finished instructions.",
    keywords:
      "calm animation AI prompt template compose variable selection writing image generation LLM instruction copy shuffle",
    dependencies: ["lucide-react"],
  },
  {
    slug: "intent-button",
    extension: "tsx",
    name: "Intent Button",
    collection: "Buttons",
    description: "Confirm a change, track its progress, and reverse it from the same control.",
    keywords: "action confirm undo submit asynchronous error retry loading",
    dependencies: ["lucide-react", "motion"],
  },
  {
    slug: "hold-button",
    extension: "tsx",
    name: "Hold Button",
    collection: "Buttons",
    description:
      "Confirm a deliberate action with a timed press, or use the two-step option with a keyboard or tap.",
    keywords:
      "calm animation hold press confirm submit publish send long press cancel safe button action",
    dependencies: ["lucide-react"],
  },
  {
    slug: "split-button",
    extension: "tsx",
    name: "Split Button",
    collection: "Buttons",
    description:
      "Keep a frequent action one click away and tuck its alternatives into a keyboard-friendly menu.",
    keywords:
      "calm animation button actions export dropdown menu download file option split action primary default",
    dependencies: ["lucide-react"],
  },
  {
    slug: "approval-stack",
    extension: "tsx",
    name: "Approval Stack",
    collection: "Review",
    description: "Review requests one at a time and undo a decision without losing your place.",
    keywords: "cards queue swipe review approve requests tasks undo",
    dependencies: ["lucide-react", "motion"],
  },
  {
    slug: "patch-review",
    extension: "tsx",
    name: "Patch Review",
    collection: "Review",
    description: "Choose which suggested edits to keep and copy the merged result.",
    keywords: "diff approve compare change revision patch editor text code merge AI suggestions",
    dependencies: ["lucide-react"],
  },
  {
    slug: "revision-rail",
    extension: "tsx",
    name: "Revision Rail",
    collection: "Review",
    description:
      "Preview saved versions, restore one and undo the change without losing your draft.",
    keywords: "history versions undo snapshots revert compare timeline drafts design poster",
    dependencies: ["lucide-react"],
  },
  {
    slug: "paper-receipt",
    extension: "tsx",
    name: "Paper Receipt",
    collection: "Review",
    description: "Open an itemized total, check the arithmetic and save a plain text receipt.",
    keywords:
      "money price invoice export download currency bill tax cart product quantity print breakdown",
    dependencies: ["lucide-react"],
  },
  {
    slug: "overlap-clock",
    extension: "tsx",
    name: "Overlap Clock",
    collection: "Time",
    description: "Find a half hour that falls inside everyone’s working day, across time zones.",
    keywords:
      "meeting time zones calendar schedule world clock timezone hours planner availability date team",
    dependencies: ["lucide-react"],
  },
  {
    slug: "mechanical-dial",
    extension: "tsx",
    name: "Mechanical Dial",
    collection: "Media",
    description: "Set a precise value with a turn, a drag, or a single step.",
    keywords: "knob slider volume value range number hardware audio input",
    dependencies: ["lucide-react"],
  },
  {
    slug: "image-compare",
    extension: "jsx",
    name: "Image Compare",
    collection: "Media",
    description:
      "Slide between two images at the same scale to inspect a retouch, a redesign or a generated variation.",
    keywords:
      "calm animation before after slider images photo compare diff reveal artwork mountain before-after lab",
    dependencies: ["lucide-react"],
  },
  {
    slug: "dither-form",
    extension: "tsx",
    name: "Dither Form",
    collection: "Media",
    description: "Spin a halftone sculpture under fixed light and save the current view as a PNG.",
    keywords:
      "halftone stipple 3d generative knot orbit flower canvas procedural sculpture drag rotate rotation animation",
    dependencies: ["lucide-react"],
  },
  {
    slug: "signal-window",
    extension: "tsx",
    name: "Signal Window",
    collection: "Media",
    description: "Select part of a waveform and measure the peak inside it.",
    keywords:
      "waveform audio sample amplitude frequency timeline range selection trim graph signal",
    dependencies: ["lucide-react"],
  },
] as const satisfies readonly CatalogEntry[];

export type Item = (typeof catalog)[number];
export type Slug = Item["slug"];

export function findItem(slug: string) {
  return catalog.find((item) => item.slug === slug);
}

// Artwork uses the same discovery paths as components but ships as original files.
export const backgrounds = [
  {
    slug: "cobalt-ridge",
    name: "Cobalt Ridge",
    description:
      "A single snow ridge rises through a field of cobalt blue. The open sky leaves room for a headline, a search box or a sign-in form.",
    alt: "A snow-covered mountain ridge in white halftone against a clear cobalt sky.",
    placement:
      "Set a short title in white near the upper left. Keep longer copy above the first third of the image, where the sky stays clear of the snow. On narrow screens, anchor the crop at 66% to keep the tallest summit in view.",
    title: "Field notes",
    align: "left",
    keywords: "mountains alpine peaks blue white dither pixel landscape wallpaper sky snow png",
    position: "66% center",
    width: 2000,
    height: 1125,
  },
  {
    slug: "cloud-range",
    name: "Cloud Range",
    description:
      "White clouds frame a break in the sky above layers of alpine peaks. Use the opening for a centered title on a cover, landing page or empty state.",
    alt: "Cloud banks framing a blue sky above a range of white halftone peaks.",
    placement:
      "Place a short heading high in the center, between the two banks of clouds. A portrait crop trims the clouds and brings the summit forward. Keep text off the detailed slopes, where white letters blend into the snow.",
    title: "Above the clouds",
    align: "center",
    keywords:
      "mountains alpine halftone peaks cobalt dither pixel landscape wallpaper sky snow png",
    position: "66% center",
    width: 1672,
    height: 941,
  },
].map((entry) => ({
  ...entry,
  collection: "Backgrounds" as const,
  src: `/backgrounds/${entry.slug}.png`,
}));

export type Background = (typeof backgrounds)[number];
export const library = [...catalog, ...backgrounds];

export function itemHref(item: Item | Background) {
  return item.collection === "Backgrounds"
    ? `/backgrounds/${item.slug}`
    : `/components/${item.slug}`;
}

export function backgroundCSS(item: Background, fit: "cover" | "contain" = "cover") {
  return `background: url("${item.src}") ${fit === "cover" ? item.position : "center"} / ${fit} no-repeat;`;
}

export function backgroundExample(item: Background) {
  return `.${item.slug} {
  min-height: 60vh;
  ${backgroundCSS(item)}
  background-color: #2030c8;
  color: white;
}`;
}

export function searchCatalog(query: string, collection?: Collection) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return library.filter((item) => {
    if (collection && item.collection !== collection) return false;
    const text = [item.name, item.collection, item.description, item.keywords, item.slug]
      .join(" ")
      .toLowerCase();
    return words.every((word) => (word === "ai" ? /\bai\b/.test(text) : text.includes(word)));
  });
}
