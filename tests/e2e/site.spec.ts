import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { catalog, library } from "../../packages/registry/catalog";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";

test("the standalone contact sheet can collect and export a shortlist offline", async ({
  page,
}) => {
  await page.goto(pathToFileURL(resolve("Ordinary-UI-Logo-Studies.html")).href);
  await expect(page.locator("button.art")).toHaveCount(12);
  await page.getByRole("button", { name: "Star Nine pieces" }).click();
  await page.getByRole("button", { name: "Star Admit one" }).click();
  await page.getByRole("button", { name: "Saved 2" }).click();
  await expect(page.locator("button.art:visible")).toHaveCount(2);
  await page.locator("button.art:visible").first().click();
  await expect(page.getByRole("dialog")).toContainText("Nine pieces");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog")).toContainText("Admit one");
  const svg = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save SVG" }).click();
  expect((await svg).suggestedFilename()).toMatch(/admit-one.svg$/);
  await page.keyboard.press("Escape");
  const sheet = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save sheet" }).click();
  expect((await sheet).suggestedFilename()).toBe("ordinary-ui-shortlist.png");
});

test("the full OrdinaryUI name is visible in the header, footer, titles and docs", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("header .brand")).toHaveText("OrdinaryUI");
  await expect(page.locator("footer .brand")).toHaveText("OrdinaryUI");
  await expect(page).toHaveTitle(/^OrdinaryUI /);
  await page.goto("/docs");
  await expect(page).toHaveTitle(/— OrdinaryUI$/);
  await expect(page.getByText(/^OrdinaryUI is an open-source/)).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "OrdinaryUI home" }).click();
  await expect(page).toHaveURL("/");
});

test("the first visit starts light even on a dark device and remembers an explicit choice", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass("light");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveClass("dark");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.goto("/components");
  await expect(page.locator("html")).toHaveClass("light");
});

test("navigate by search and keep preview state across code tabs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search components" }).click();
  await page.getByRole("combobox", { name: "Search components" }).fill("volume");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Search components" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Mechanical Dial", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Temperature" }).click();
  const dial = page.getByRole("slider");
  await dial.press("ArrowUp");
  await expect(dial).toHaveValue("22.5");
  await page.getByRole("tab", { name: "Code" }).click();
  await expect(page.getByRole("button", { name: "Copy source" })).toBeVisible();
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect(dial).toHaveValue("22.5");
  await page.getByRole("button", { name: "Reset preview" }).click();
  await expect(dial).toHaveValue("65");
  await page.getByRole("link", { name: "Open standalone demo" }).click();
  await expect(page.getByRole("slider")).toHaveValue("65");
  await page.getByRole("button", { name: "Hide controls" }).click();
  await expect(page.getByRole("navigation", { name: "Demo controls" })).toHaveCount(0);
  await page.getByRole("button", { name: "Show controls" }).click();
  await expect(page.getByRole("navigation", { name: "Demo controls" })).toBeVisible();
});

test("filter the gallery, review a request, and undo it", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(
    catalog.filter((item) => item.collection === "Review").length,
  );
  await page.getByRole("button", { name: "Approve" }).click();
  const front = page
    .getByRole("region", { name: "Approval queue" })
    .locator('[data-depth="0"]:not([inert])');
  await expect(front).toContainText("Publish release notes");
  await page.getByRole("button", { name: "Undo last decision" }).click();
  await expect(front).toContainText("Merge pull request");
  await page.getByRole("button", { name: "List view" }).click();
  await page.getByRole("searchbox").fill("missing");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator(".component-list a")).toHaveCount(library.length);
});

test("intent and context controls work in the gallery", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await page.getByRole("button", { name: "Confirm archive" }).click();
  await page.getByRole("button", { name: "Archived Undo" }).click();
  await expect(page.getByRole("button", { name: "Archive", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Fit to limit" }).click();
  await expect(page.getByText("3,600 tokens left")).toBeVisible();
  await page.getByRole("button", { name: "Select all" }).click();
  await expect(page.getByText("500 tokens over")).toBeVisible();
});

test("the canvas updates, resets and exports", async ({ page }) => {
  await page.goto("/demo/dither-form?autoRotate=false");
  const canvas = page.locator("canvas");
  const frame = () =>
    canvas.evaluate((node: HTMLCanvasElement) => {
      const context = node.getContext("2d")!;
      const pixels = context.getImageData(0, 0, node.width, node.height).data;
      let coverage = 0;
      for (let i = 3; i < pixels.length; i += 4) coverage += pixels[i];
      return coverage;
    });
  await expect.poll(frame).toBeGreaterThan(0);
  const initial = await frame();
  await page.getByRole("button", { name: "Turn right", exact: true }).click();
  await expect.poll(frame).not.toBe(initial);
  await page.getByRole("button", { name: "Reset orientation" }).click();
  await expect.poll(frame).toBe(initial);
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  expect((await file).suggestedFilename()).toBe("knot.png");
});

test("all component pages have a matching source and standalone route", async ({
  page,
  request,
}) => {
  for (const item of catalog) {
    const url = "/components/" + item.slug;
    expect((await page.goto(url))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(item.name);
    await expect(page.getByRole("link", { name: "Open standalone demo" })).toHaveAttribute(
      "href",
      "/demo/" + item.slug,
    );
    expect((await request.get("/demo/" + item.slug)).status()).toBe(200);
    const json = await (await request.get("/r/" + item.slug + ".json")).json();
    const filename = `${item.slug}.${item.extension}`;
    expect(json.files[0].path).toBe("ui/" + filename);
    expect(json.files[0].content).toBe(
      await readFile(resolve("packages/registry/src", filename), "utf8"),
    );
    const markdown = await (await request.get(`/md/${item.slug}.md`)).text();
    expect(markdown).toContain("~~~" + item.extension + "\n");
    await expect(page.locator(".detail-section .code-bar > span")).toHaveText(
      "example." + item.extension,
    );
    await page.getByRole("tab", { name: "Code", exact: true }).click();
    await expect(page.locator(".component-preview .code-bar > span")).toHaveText(filename);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy();
  }
});

for (const route of ["/", "/components"]) {
  test(`${route} has no automated accessibility violations in both themes`, async ({ page }) => {
    await page.goto(route);
    for (const mode of ["light", "dark"]) {
      await expect(page.locator("html")).toHaveClass(new RegExp(mode));
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(audit.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
      if (mode === "light") await page.getByRole("button", { name: "Toggle color theme" }).click();
    }
  });
}
