import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("the collection, query and layout survive a page visit and reload", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await page.getByRole("button", { name: "List view" }).click();
  await page.getByRole("searchbox").fill("editor");
  await expect(page.locator(".component-list a")).toHaveCount(1);
  const url = page.url();
  expect(new URL(url).searchParams.get("q")).toBe("editor");
  await page.getByRole("link", { name: /Patch Review/ }).click();
  await expect(page.getByRole("heading", { name: "Patch Review", level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url);
  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("editor");
  await expect(page.getByRole("button", { name: "Review", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".component-list a")).toHaveCount(1);
});

test("the keyboard search can find the installation guide", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search components" }).click();
  await page.getByRole("combobox", { name: "Search components" }).fill("install");
  await page.getByRole("combobox", { name: "Search components" }).press("Enter");
  await expect(page).toHaveURL(/\/docs\/installation$/);
  await expect(page.getByRole("heading", { name: "Installation", level: 1 })).toBeVisible();
  await expect(page.locator(".command-line").last()).toContainText(
    new URL(page.url()).origin + "/r/mechanical-dial.json",
  );
});

test("customized settings are safe to share and survive full-screen mode", async ({ page }) => {
  await page.goto("/components/mechanical-dial");
  await page.getByRole("button", { name: "Temperature" }).click();
  await page.getByRole("button", { name: "Customize" }).click();
  await page.getByLabel("Label", { exact: true }).fill("Oven & hob");
  await page.getByRole("slider", { name: /Starting value/ }).press("ArrowUp");
  const dial = page.getByRole("slider", { name: "Oven & hob" });
  await expect(dial).toHaveValue("22.5");
  await page.getByRole("link", { name: "Open standalone demo" }).click();
  await expect(page).toHaveURL(/\/demo\/mechanical-dial\?/);
  await expect(dial).toHaveValue("22.5");
  await page.reload();
  await expect(dial).toHaveValue("22.5");
  await dial.press("ArrowRight");
  await expect(dial).toHaveValue("23");
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(dial).toHaveValue("22.5");
  await page.getByRole("link", { name: "Mechanical Dial" }).click();
  await page.getByRole("button", { name: "Reset preview" }).click();
  await expect(page.getByRole("slider", { name: "Volume" })).toHaveValue("65");
  await expect(page).toHaveURL(/\/components\/mechanical-dial$/);
});

test("invalid link parameters cannot break the examples", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/demo/overlap-clock?date=2026-13-55&initialMinute=NaN");
  await expect(page.getByRole("slider", { name: "UTC time" })).toHaveAttribute(
    "aria-valuetext",
    "14:30 UTC",
  );
  await page.goto("/demo/patch-review?filename=%3Csvg%3E");
  await expect(page.getByText("<svg>", { exact: true })).toBeVisible();
  await page.goto("/demo/mechanical-dial?value=135&disabled=invalid");
  await expect(page.getByRole("slider")).toHaveValue("100");
  await expect(page.getByRole("slider")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("an exported receipt contains the full order even when collapsed", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "View 3 items" }).click();
  await expect(page.getByText("2 × Postcard")).toBeVisible();
  await page.getByRole("button", { name: "Hide details" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download text receipt" }).click();
  const receipt = await file;
  expect(receipt.suggestedFilename()).toBe("No-0148.txt");
  const text = await readFile(await receipt.path(), "utf8");
  expect(text).toContain("2 × Postcard\t$5.00");
  expect(text).toContain("Total\t$24.50");
});

test("the waveform can be shifted as a block and trimmed with a keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/demo/signal-window");
  const chart = page
    .getByRole("region", { name: "Swells selection" })
    .locator("svg[viewBox='0 0 288 80']");
  const box = await chart.boundingBox();
  if (!box) throw new Error("Expected a visible waveform");
  const start = page.getByRole("slider", { name: "Selection start" });
  const end = page.getByRole("slider", { name: "Selection end" });
  const oldStart = Number(await start.inputValue()),
    oldEnd = Number(await end.inputValue());
  await page.mouse.move(box.x + box.width * 0.5, box.y + 20);
  expect(await chart.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.61, box.y + 22, { steps: 6 });
  await page.mouse.up();
  const a = Number(await start.inputValue()),
    b = Number(await end.inputValue());
  expect(a).toBeGreaterThan(oldStart);
  expect(b - a).toBe(oldEnd - oldStart);
  await end.press("ArrowLeft");
  await expect(end).toHaveValue(String(b - 1));
  await page.getByRole("button", { name: "Reset selection" }).click();
  await expect(start).toHaveValue(String(oldStart));
});

test("the review demos apply only explicit decisions", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("Field notes, p. 3", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Preview 01/ }).click();
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(page.getByRole("button", { name: /Preview 01.*current/ })).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByRole("button", { name: /Preview 04.*current/ })).toBeVisible();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page.getByRole("button", { name: "Keep", exact: true }).click();
  await page.getByRole("button", { name: "Result", exact: true }).click();
  await expect(page.getByLabel("Merged result")).toHaveValue(
    "export const settings = {\n  timeout: 8000,\n  retries: 1,\n  debug: true,\n};\n",
  );
});
