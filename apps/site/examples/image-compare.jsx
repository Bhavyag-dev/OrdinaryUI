"use client";

import { ImageCompare } from "@ordinary/registry/image-compare";

const ridge = {
  src: "/backgrounds/cobalt-ridge.png",
  alt: "White halftone ridge against an open blue sky",
  label: "Cobalt Ridge",
};
const range = {
  src: "/backgrounds/cloud-range.png",
  alt: "A mountain range under clouds in a cobalt sky",
  label: "Cloud Range",
};

/** @param {{ reversed: boolean, position: number, reveal: boolean }} props */
export function Preview({ reversed, position, reveal }) {
  return (
    <ImageCompare
      before={reversed ? range : ridge}
      after={reversed ? ridge : range}
      defaultPosition={position}
      reveal={reveal}
    />
  );
}
