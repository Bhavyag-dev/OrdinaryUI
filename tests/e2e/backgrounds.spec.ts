import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { backgrounds, backgroundCSS, backgroundExample } from "../../packages/registry/catalog";

test("a gallery card opens the guide before an optional full-screen preview", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Backgrounds", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(backgrounds.length);
  await expect(page).toHaveURL(/collection=backgrounds/);
  await page.getByRole("link", { name: /^Cobalt Ridge/ }).click();
  await expect(page).toHaveURL("/backgrounds/cobalt-ridge");
  await expect(page.locator("h1")).toHaveText("Cobalt Ridge");
  const viewer = page.locator("dialog.background-viewer");
  await expect(viewer).toHaveCount(0);
  const preview = page.getByRole("region", { name: "Background preview" });
  const expand = preview.getByRole("button", { name: "Open full-screen preview" });
  await preview.getByRole("button", { name: "Mobile preview" }).click();
  await preview.getByRole("button", { name: "Sample title" }).click();
  await expect(preview.getByText("Field notes")).toBeVisible();
  const crop = await preview.getByRole("img").boundingBox();
  expect(crop!.width).toBeLessThan(crop!.height);
  await expand.click();
  await expect(viewer).toHaveAccessibleName("Cobalt Ridge");
  const image = viewer.getByRole("img");
  await expect(image).toHaveCSS("object-fit", "cover");
  await viewer.getByRole("button", { name: "Fit", exact: true }).click();
  await expect(image).toHaveCSS("object-fit", "contain");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toHaveAccessibleName("Cloud Range");
  await expect(image).toHaveCSS("object-fit", "contain");
  const download = page.waitForEvent("download");
  await viewer.getByRole("link", { name: "Download PNG" }).click();
  const png = await download;
  expect(png.suggestedFilename()).toBe("cloud-range.png");
  expect(
    (await readFile(await png.path())).equals(
      await readFile("apps/site/public/backgrounds/cloud-range.png"),
    ),
  ).toBe(true);
  await viewer.getByRole("button", { name: "Previous background" }).click();
  await expect(viewer).toHaveAccessibleName("Cobalt Ridge");
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(expand).toBeFocused();
  await expect(page).toHaveURL("/backgrounds/cobalt-ridge");
  await page
    .getByRole("navigation", { name: "More backgrounds" })
    .getByRole("link", { name: "Cloud Range" })
    .click();
  await expect(page.locator("h1")).toHaveText("Cloud Range");
  await expect(viewer).toHaveCount(0);
  await page.getByRole("link", { name: "Compare the two mountain prints" }).click();
  await expect(page.getByRole("button", { name: "Clouds first" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator(".docs-actions").getByRole("link", { name: "Cobalt Ridge" }).click();
  await expect(page).toHaveURL("/backgrounds/cobalt-ridge");
});

test("all background pages have public guides, correct CSS and working legacy links", async ({
  page,
  request,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copied = text;
        },
      },
    });
  });
  for (const item of backgrounds) {
    await page.goto("/backgrounds?preview=" + item.slug);
    expect(new URL(page.url()).pathname).toBe("/backgrounds/" + item.slug);
    await expect(page).toHaveTitle(item.name + " — OrdinaryUI");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".component-heading p")).toHaveText(item.description);
    await expect(page.locator(".wide-nav [aria-current]")).toHaveText(item.name);
    await expect(page.getByRole("img", { name: item.alt })).toBeVisible();
    await expect(page.locator(".detail-section")).toContainText(item.placement);
    await page.getByRole("button", { name: "Copy CSS" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-copied", backgroundCSS(item));
    await page.getByRole("button", { name: "Copy example" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-copied", backgroundExample(item));
    const guide = await request.get("/md/" + item.slug + ".md");
    expect(guide.ok()).toBe(true);
    expect(await guide.text()).toContain(backgroundExample(item));
    await page.reload();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText(item.name);
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  }
  expect((await request.get("/backgrounds/no-such-print")).status()).toBe(404);
});

test("search opens the guide and Back preserves gallery filters and list view", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search components" }).click();
  await page.getByRole("combobox", { name: "Search components" }).fill("cloud range");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/backgrounds/cloud-range");
  await page.locator(".component-heading").getByRole("link", { name: "Backgrounds" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("ridge");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page).toHaveURL(/q=ridge/);
  await page.getByRole("button", { name: "List view" }).click();
  await page
    .locator(".component-list")
    .getByRole("link", { name: /Cobalt Ridge/ })
    .click();
  await expect(page.locator("h1")).toHaveText("Cobalt Ridge");
  await page.goBack();
  await expect(search).toHaveValue("ridge");
  await expect(page.locator(".component-list a")).toHaveCount(1);
});

test("previewing a local background never sends the file or replaces gallery entries", async ({
  page,
}) => {
  await page.goto("/backgrounds");
  const upload = page.getByLabel("Choose a local background");
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET" || request.url().includes("local-test.png"))
      sent.push(request.url());
  });
  await upload.setInputFiles({
    name: "local-test.png",
    mimeType: "image/png",
    buffer: await readFile("apps/site/public/backgrounds/cobalt-ridge.png"),
  });
  const viewer = page.getByRole("dialog", { name: "local-test.png" });
  await expect(viewer.getByRole("img")).toHaveAttribute("src", /^blob:/);
  await expect
    .poll(() => viewer.getByRole("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(2000);
  await expect(viewer.getByRole("button", { name: "Copy CSS" })).toHaveCount(0);
  await viewer.getByRole("button", { name: "Close preview" }).click();
  await expect(page.getByRole("article")).toHaveCount(backgrounds.length);
  await expect(page).toHaveURL("/backgrounds");
  expect(sent).toEqual([]);
});
