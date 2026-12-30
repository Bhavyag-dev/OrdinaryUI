import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { catalog, collections, searchCatalog } from "../../packages/registry/catalog";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function clipboard(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    });
  });
}

test("the library groups all entries once and keeps category links and filters consistent", async ({
  page,
}) => {
  await page.goto("/components");
  await expect(page.locator(".gallery-card")).toHaveCount(catalog.length);
  const titles = await page
    .locator(".group-title")
    .evaluateAll((nodes) => nodes.map((n) => n.textContent?.replace(/\d+/g, "").trim()));
  expect(titles).toEqual(collections);
  for (const name of collections) {
    await button(page, name).click();
    await expect(page.getByRole("article")).toHaveCount(searchCatalog("", name).length);
    await expect(button(page, name)).toHaveAttribute("aria-pressed", "true");
    expect(new URL(page.url()).searchParams.get("collection")).toBe(name.toLowerCase());
  }
  await page.goto("/components?collection=intelligence");
  await expect(button(page, "AI")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/components?q=calm");
  await expect(page.getByRole("article")).toHaveCount(7);
  await expect(page.locator("body")).not.toContainText("Voice Bloom");
});

test("a voice prompt plays silently, pauses, seeks by word and copies the whole utterance", async ({
  page,
}) => {
  await clipboard(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/demo/voice-transcript");
  const position = page.getByRole("slider", { name: "Transcript position" });
  await expect.poll(async () => Number(await position.inputValue())).toBeGreaterThan(0.01);
  await button(page, "Pause transcript").click();
  await position.press("Home");
  await position.press("ArrowRight");
  await expect(position).toHaveValue("0.51");
  await expect(position).toHaveAttribute("aria-valuetext", /these$/);
  await position.press("End");
  await button(page, "Replay transcript").click();
  await expect(button(page, "Pause transcript")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(button(page, "Play transcript")).toBeVisible();
  await button(page, "Copy transcript").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-copied",
    "Turn these meeting notes into a short brief for the design team.",
  );
});

test("prompt choices, weight swapping and citations have real outputs", async ({ page }) => {
  await clipboard(page);
  await page.goto("/demo/prompt-builder");
  await page.getByRole("combobox", { name: "Tone" }).selectOption("formal");
  await page.getByRole("combobox", { name: "Audience" }).selectOption("founders");
  await button(page, "Copy prompt").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-copied",
    "Write a launch note for founders in a formal voice.",
  );
  await button(page, "Shuffle").click();
  await expect(page.getByRole("combobox", { name: "Tone" })).not.toHaveValue("formal");
  await page.goto("/demo/prompt-blend");
  const mix = page.getByRole("slider", { name: "Precise weight" });
  await button(page, "Swap weights").click();
  await expect(mix).toHaveAttribute("aria-valuetext", "Precise 35%, Playful 65%");
  await mix.press("End");
  await expect(mix).toHaveAttribute("aria-valuetext", "Precise 100%, Playful 0%");
  await page.goto("/demo/citation-tabs");
  await button(page, "Source 02, Cloud Range").click();
  await expect(page.getByRole("blockquote")).toContainText("two banks of clouds");
  await page.getByRole("link", { name: "Cloud Range" }).click();
  await expect(page).toHaveURL("/backgrounds/cloud-range");
  await expect(page.locator("h1")).toHaveText("Cloud Range");
});

test("leaving a hold cancels, releasing when ready confirms, and a tap can cancel too", async ({
  page,
}) => {
  await page.goto("/demo/hold-button?duration=500");
  const idle = button(page, "Hold to publish");
  await expect(idle).toBeVisible();
  const r = (await idle.boundingBox())!;
  await page.mouse.move(r.x + 50, r.y + 23);
  await page.mouse.down();
  await expect(button(page, "Keep holding")).toBeVisible();
  await page.mouse.move(r.x + 50, r.y - 30);
  await page.mouse.up();
  await expect(idle).toBeVisible();
  if (test.info().project.name === "webkit") await idle.tap();
  else await idle.click();
  await button(page, "Cancel").click();
  await expect(idle).toBeVisible();
  await page.mouse.move(r.x + 50, r.y + 23);
  await page.mouse.down();
  await expect(button(page, "Release to confirm")).toBeVisible();
  await page.mouse.up();
  await expect(button(page, "Done")).toBeVisible();
});

test("the split menu handles keyboard selection, Escape and field note exports", async ({
  page,
}) => {
  await page.goto("/components/split-button");
  const open = button(page, "Choose action");
  await open.press("ArrowDown");
  await expect(page.getByRole("menuitemradio", { name: "Save text" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await open.click();
  await page.getByRole("menuitemradio", { name: "Save JSON" }).click();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  const file = page.waitForEvent("download");
  await button(page, "Save JSON").click();
  const result = await file;
  expect(result.suggestedFilename()).toBe("field-notes.json");
  expect(JSON.parse(await readFile(await result.path(), "utf8"))).toMatchObject({
    title: "Field notes",
  });
});

test("the two prints remain aligned while the comparison divider moves", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/demo/image-compare");
  const split = page.getByRole("slider", { name: "Compare images" });
  await expect.poll(() => split.inputValue()).not.toBe("50");
  const r = (await split.boundingBox())!;
  await page.mouse.click(r.x + r.width * 0.28, r.y + r.height * 0.5);
  expect(Number(await split.inputValue())).toBeCloseTo(28, -1);
  await split.press("End");
  await expect(split).toHaveValue("100");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(split).toHaveValue("100");
  await split.press("ArrowLeft");
  await expect(split).toHaveValue("99");
  const pictures = page.getByRole("img");
  await expect(pictures).toHaveCount(2);
  expect(await pictures.first().boundingBox()).toEqual(await pictures.last().boundingBox());
});

test("the contacts agent still retries against local data", async ({ page }) => {
  await page.goto("/demo/agent-trace?variant=Contacts");
  await button(page, "Retry").click();
  await expect(page.getByText(/ada@example.com/)).toBeVisible();
});
