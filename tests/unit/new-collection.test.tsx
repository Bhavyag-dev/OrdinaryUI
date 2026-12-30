import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import {
  catalog,
  collections,
  findCollection,
  library,
  searchCatalog,
} from "../../packages/registry/catalog";
import { CitationTabs } from "../../packages/registry/src/citation-tabs";
import { VoiceTranscript } from "../../packages/registry/src/voice-transcript";
import { PromptBuilder } from "../../packages/registry/src/prompt-builder";
import { PromptBlend } from "../../packages/registry/src/prompt-blend";
import { HoldButton } from "../../packages/registry/src/hold-button";
import { SplitButton } from "../../packages/registry/src/split-button";
import { ImageCompare } from "../../packages/registry/src/image-compare";

const button = (name: string | RegExp) => screen.getByRole("button", { name });

test("collections contain each item once in navigation order, including older links", () => {
  expect(new Set(library.map((item) => item.slug)).size).toBe(library.length);
  expect([...new Set(library.map((item) => item.collection))]).toEqual([...collections]);
  expect(findCollection("INTELLIGENCE")).toBe("AI");
  expect(findCollection("Patterns")).toBe("Review");
  expect(findCollection("lab")).toBe("Media");
  expect(findCollection("toString")).toBeUndefined();
  expect(searchCatalog("ai").some((item) => item.slug === "revision-rail")).toBe(false);
  expect(catalog.filter((item) => item.collection === "Buttons").length).toBeGreaterThanOrEqual(3);
});

test("a controlled transcript requests exact word positions and lets its player own playback", () => {
  const seek = vi.fn(),
    play = vi.fn();
  const words = [
    { text: "Meet", start: 0 },
    { text: "at", start: 0.4 },
    { text: "noon", start: 1.3 },
  ];
  const props = { words, duration: 2, onSeek: seek, onPlayingChange: play };
  const { rerender } = render(<VoiceTranscript {...props} currentTime={0.7} playing />);
  fireEvent.click(button("Pause transcript"));
  expect(play).toHaveBeenCalledWith(false);
  const range = screen.getByRole("slider") as HTMLInputElement;
  fireEvent.keyDown(range, { key: "ArrowRight" });
  expect(seek).toHaveBeenLastCalledWith(1.3);
  expect(range.value).toBe("0.7");
  fireEvent.keyDown(range, { key: "ArrowLeft" });
  expect(seek).toHaveBeenLastCalledWith(0);
  rerender(<VoiceTranscript {...props} currentTime={2} playing={false} />);
  fireEvent.click(button("Replay transcript"));
  expect(seek).toHaveBeenLastCalledWith(0);
  expect(play).toHaveBeenLastCalledWith(true);
});

test("mix weights are complementary and controlled values wait for their parent", () => {
  const change = vi.fn();
  render(<PromptBlend value={83} onChange={change} />);
  fireEvent.click(button("Swap weights"));
  expect(change).toHaveBeenLastCalledWith(17, 83);
  const slider = screen.getByRole("slider") as HTMLInputElement;
  fireEvent.change(slider, { target: { value: "100" } });
  expect(change).toHaveBeenLastCalledWith(100, 0);
  expect(slider.value).toBe("83");
});

test("changing and shuffling a template preserves punctuation and fixed options", async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <PromptBuilder
      template={[
        "Draw ",
        { id: "scene", label: "Scene", options: ["snow", "rain"] },
        " in ",
        { id: "style", label: "Style", options: ["ink"] },
        ".",
      ]}
      onChange={change}
    />,
  );
  await user.selectOptions(screen.getByLabelText("Scene"), "rain");
  expect(change).toHaveBeenLastCalledWith("Draw rain in ink.", { scene: "rain", style: "ink" });
  await user.click(button("Shuffle"));
  expect(change).toHaveBeenLastCalledWith("Draw snow in ink.", { scene: "snow", style: "ink" });
});

test("sources reveal their exact excerpt and survive removal of the active item", () => {
  const sources = [
    { id: "a", source: "Log", excerpt: "First" },
    { id: "b", source: "Index", excerpt: "Second", href: "/index" },
  ];
  const choose = vi.fn();
  const { rerender } = render(<CitationTabs citations={sources} onSelect={choose} />);
  fireEvent.click(button(/Source 02/));
  expect(choose).toHaveBeenCalledWith(sources[1]);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/index");
  rerender(<CitationTabs citations={sources.slice(0, 1)} />);
  expect(button(/Source 01/).getAttribute("aria-pressed")).toBe("true");
  rerender(<CitationTabs citations={[]} />);
  expect(screen.getByText("No sources cited.")).toBeDefined();
});

test("a comparison reports actual changes and keeps both original alt texts", () => {
  const change = vi.fn();
  render(
    <ImageCompare
      before={{ src: "/a.png", alt: "Sketch", label: "A" }}
      after={{ src: "/b.png", alt: "Print", label: "B" }}
      defaultPosition={137}
      onChange={change}
    />,
  );
  expect(screen.getAllByRole("img").map((img) => img.getAttribute("alt"))).toEqual([
    "Print",
    "Sketch",
  ]);
  const range = screen.getByRole("slider") as HTMLInputElement;
  expect(range.value).toBe("100");
  fireEvent.change(range, { target: { value: 17 } });
  expect(change).toHaveBeenCalledWith(17);
  expect(range.getAttribute("aria-valuetext")).toBe("A 17%, B 83%");
});

test("a keyboard confirmation cancels, recovers from failure and commits only once", async () => {
  const user = userEvent.setup();
  const confirm = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
  render(<HoldButton onConfirm={confirm} />);
  await user.tab();
  await user.keyboard("{Enter}{Escape}");
  expect(confirm).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(button("Hold to publish"));
  await user.keyboard("{Enter}{Enter}");
  expect(await screen.findByText(/Failed/)).toBeDefined();
  await user.keyboard("{Enter}{Enter}{Enter}");
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(button("Done")).toBeDefined();
});

test("the split menu chooses an option without executing it", async () => {
  const user = userEvent.setup(),
    run = vi.fn();
  render(
    <SplitButton
      actions={[
        { id: "a", label: "Text" },
        { id: "b", label: "Markdown" },
      ]}
      onAction={run}
    />,
  );
  await user.click(button("Choose action"));
  await user.keyboard("{End}{Enter}");
  expect(document.activeElement).toBe(button("Choose action"));
  expect(run).not.toHaveBeenCalled();
  await user.click(button("Markdown"));
  expect(run).toHaveBeenCalledWith("b");
});
