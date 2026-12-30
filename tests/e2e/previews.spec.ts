import { expect, test, type Locator } from "@playwright/test";
import { catalog } from "../../packages/registry/catalog";

async function playing(video: Locator) {
  await expect
    .poll(() =>
      video.evaluate(
        (v: HTMLVideoElement) => v.muted && !v.paused && v.currentTime > 0 && v.videoWidth === 800,
      ),
    )
    .toBe(true);
}

test.describe("Documentation previews", () => {
  test.use({
    viewport: { width: 1280, height: 720 },
    hasTouch: false,
    reducedMotion: "no-preference",
  });

  test("the hovered row follows sidebar scrolling and the preview accepts the pointer", async ({
    page,
  }) => {
    const loads = new Set<string>();
    page.on("request", (request) => {
      if (request.url().includes("/previews/")) loads.add(new URL(request.url()).pathname);
    });
    await page.goto("/docs");
    const nav = page.locator(".wide-nav");
    const preview = page.locator(".link-preview");
    const voice = nav.getByRole("link", { name: "Voice Transcript" });
    await expect(voice).toBeVisible();
    expect(loads.size).toBe(0);
    await voice.hover();
    await expect(preview).toHaveAttribute("data-slug", "voice-transcript");
    await playing(preview.locator("video"));
    expect([...loads].every((path) => path.includes("voice-transcript-light."))).toBe(true);
    // Keep the cursor stationary and put a different link beneath it.
    await nav.evaluate((node) => {
      const y = (slug: string) =>
        node.querySelector('a[href="/components/' + slug + '"]')!.getBoundingClientRect().top;
      node.scrollTop += y("hold-button") - y("voice-transcript");
    });
    await expect(preview).toHaveAttribute("data-slug", "hold-button");
    await playing(preview.locator("video"));
    await preview.getByRole("button", { name: "Pause demo" }).click();
    await expect(preview.getByRole("button", { name: "Play demo" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);
    await nav.getByRole("link", { name: "Hold Button" }).click();
    await expect(page).toHaveURL(/\/components\/hold-button$/);
    await expect(page.getByRole("button", { name: "Hold to publish" })).toBeVisible();
    await expect(preview).toHaveCount(0);
  });

  test("tabbing through guides keeps the preview visible and never moves focus into it", async ({
    page,
    browserName,
  }) => {
    await page.goto("/docs/installation");
    const nav = page.locator(".wide-nav");
    const preview = page.locator(".link-preview");
    const link = (name: string) => nav.getByRole("link", { name, exact: true });
    // WebKit on macOS skips links on Tab unless full keyboard access is enabled.
    const nextLink = browserName === "webkit" ? "Alt+Tab" : "Tab";
    await link("All components").focus();
    await page.keyboard.press(nextLink);
    await expect(link("Voice Transcript")).toBeFocused();
    await playing(preview.locator("video"));
    await page.keyboard.press("Space");
    await expect(preview.getByRole("button", { name: "Play demo" })).toBeVisible();
    await page.keyboard.press(nextLink);
    await expect(preview).toHaveAttribute("data-slug", "prompt-blend");
    await link("Cloud Range").focus();
    await expect(preview.locator("img")).toHaveAttribute("src", "/backgrounds/cloud-range.png");
    await expect(preview.locator("video")).toHaveCount(0);
    await expect(preview).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);
    await expect(link("Cloud Range")).toBeFocused();
  });

  test("inline guide links and catalog rows preview without navigating", async ({ page }) => {
    const preview = page.locator(".link-preview");
    await page.goto("/docs");
    await page.locator(".prose").getByRole("link", { name: "Mechanical Dial" }).hover();
    await expect(preview).toHaveAttribute("data-slug", "mechanical-dial");
    await page.mouse.move(1, 1);
    await expect(preview).toHaveCount(0);
    await page.goto("/components?view=list");
    await page.locator('.component-list a[href="/components/prompt-blend"]').hover();
    await expect(preview).toHaveAttribute("data-slug", "prompt-blend");
    await expect(page).toHaveURL(/\/components\?view=list$/);
  });
});

test("watching a demo preserves the live control, its settings and keyboard focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/components/mechanical-dial?value=42");
  const slider = page.getByRole("slider", { name: "Volume" });
  await expect(slider).toHaveValue("42");
  await slider.press("ArrowUp");
  const trigger = page.locator(".preview-toolbar .watch-demo");
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Mechanical Dial preview" });
  await playing(dialog.locator("video"));
  await expect(dialog.getByRole("link")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(slider).toHaveValue("43");
  await expect(page).toHaveURL(/mechanical-dial\?value=42$/);
});

test.describe("Touch previews", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" });

  test("reduced motion starts with the poster, then plays on request", async ({ page }) => {
    await page.goto("/docs");
    await page.getByRole("button", { name: "Toggle color theme" }).tap();
    await page.locator(".narrow-nav summary").tap();
    const nav = page.getByRole("navigation", { name: "Documentation" });
    await nav.getByRole("button", { name: "Watch Prompt Blend demo" }).tap();
    const dialog = page.getByRole("dialog", { name: "Prompt Blend preview" });
    const video = dialog.locator("video");
    await expect(video).toHaveAttribute("poster", "/previews/prompt-blend-dark.webp");
    await expect(video).toHaveJSProperty("paused", true);
    await expect(video).toHaveJSProperty("loop", false);
    await dialog.getByRole("button", { name: "Play demo" }).tap();
    await playing(video);
    await dialog.getByRole("link", { name: "Open component" }).tap();
    await expect(page).toHaveURL(/\/components\/prompt-blend$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".link-preview")).toHaveCount(0);
  });
});

test("each component has a guide recording and a still frame in both themes", async ({
  page,
  request,
}) => {
  await page.goto("/components");
  await expect(page.locator(".gallery-card .watch-demo")).toHaveCount(catalog.length);
  for (const { slug } of catalog) {
    for (const theme of ["light", "dark"]) {
      const src = "/previews/" + slug + "-" + theme;
      for (const [extension, mime] of [
        [".mp4", "video/mp4"],
        [".webp", "image/webp"],
      ]) {
        const result = await request.head(src + extension);
        expect(result.ok(), src + extension).toBe(true);
        expect(result.headers()["content-type"]).toContain(mime);
      }
    }
  }
});
