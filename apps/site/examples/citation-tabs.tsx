"use client";

import { CitationTabs, type Citation } from "@ordinary/registry/citation-tabs";

const art: Citation[] = [
  {
    id: "sky",
    source: "Cobalt Ridge",
    location: "Description",
    excerpt: "The open sky leaves room for a headline, a search box or a sign-in form.",
    href: "/backgrounds/cobalt-ridge",
  },
  {
    id: "cloud",
    source: "Cloud Range",
    location: "Text placement",
    excerpt: "Place a short heading high in the center, between the two banks of clouds.",
    href: "/backgrounds/cloud-range",
  },
  {
    id: "snow",
    source: "Cobalt Ridge",
    location: "Text placement",
    excerpt: "On narrow screens, anchor the crop at 66% to keep the tallest summit in view.",
    href: "/backgrounds/cobalt-ridge#placement",
  },
];
const interviews: Citation[] = [
  {
    id: "1",
    source: "Studio interview",
    location: "Maya · 02:11",
    excerpt: "I sketch each idea at the size someone will actually see it.",
  },
  {
    id: "2",
    source: "Field notes",
    location: "Page 12",
    excerpt: "People looked for a way to compare the two drafts before saving.",
  },
  {
    id: "3",
    source: "Studio interview",
    location: "Noor · 08:12",
    excerpt: "What I miss most is seeing the sketch next to the final print.",
  },
];

export function Preview({ linked, count }: { linked: boolean; count: number }) {
  return <CitationTabs citations={(linked ? art : interviews).slice(0, count)} />;
}
