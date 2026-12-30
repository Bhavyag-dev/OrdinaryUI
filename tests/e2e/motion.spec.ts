import { expect, test, type Page } from "@playwright/test";

async function freezeClock(page: Page, path: string) {
  await page.clock.install();
  await page.goto(path);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
}

function print(page: Page) {
  return page
    .locator("canvas")
    .first()
    .evaluate((node: HTMLCanvasElement) => {
      const pixels = node.getContext("2d")!.getImageData(0, 0, node.width, node.height).data;
      let ink = 0;
      for (let i = 3; i < pixels.length; i += 4) ink += pixels[i];
      return ink;
    });
}

test("the Lab opens its displayed variants and shares the playback setting", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab");
  await expect(page.getByRole("button", { name: "Pause rotation" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Dither Form/ })).toHaveAttribute(
    "href",
    "/components/dither-form?variant=Bloom",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Play rotation" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("link", { name: /Dither Form/ }).click();
  await expect(page.getByRole("button", { name: "Bloom", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Customize" }).click();
  await page.getByLabel("Enable auto-rotation").uncheck();
  await page.getByRole("link", { name: "Open standalone demo" }).click();
  await expect(page).toHaveURL(/\/demo\/dither-form\?variant=Bloom&autoRotate=false$/);
  await expect(page.getByRole("button", { name: /^Rotate bloom/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Play|Pause) rotation/ })).toHaveCount(0);
});

test("the sculpture can be caught, thrown, paused and turned by hand", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await freezeClock(page, "/demo/dither-form");
  const advance = async () => {
    await page.clock.runFor(160);
    return print(page);
  };
  const pause = page.getByRole("button", { name: "Pause rotation" });
  await expect(pause).toBeVisible();
  await expect.poll(advance).toBeGreaterThan(0);
  const initial = await print(page);
  await expect.poll(advance).not.toBe(initial);
  const box = (await page.locator("canvas").boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const held = await print(page);
  expect(await advance()).toBe(held);
  await page.mouse.move(x + 52, y - 12, { steps: 5 });
  await page.clock.runFor(32);
  expect(await print(page)).not.toBe(held);
  await page.mouse.up();
  const released = await advance();
  expect(await advance()).not.toBe(released);
  await page.clock.runFor(2100);
  const resumed = await print(page);
  expect(await advance()).not.toBe(resumed);

  await pause.click();
  const paused = await advance();
  expect(await advance()).toBe(paused);
  await page.getByRole("button", { name: /^Rotate knot/ }).press("ArrowUp");
  await page.clock.runFor(400);
  const adjusted = await print(page);
  expect(adjusted).not.toBe(paused);
  expect(await advance()).toBe(adjusted);
  await page.getByRole("button", { name: "Play rotation" }).click();
  await expect.poll(advance).not.toBe(adjusted);
});

test("reduced motion starts the homepage sculpture still and keeps manual controls usable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await freezeClock(page, "/");
  const hero = page.locator(".sculpture");
  await hero.scrollIntoViewIfNeeded();
  await expect(hero.locator("canvas")).toBeInViewport({ ratio: 0.9 });
  await expect(hero.getByRole("button", { name: "Play rotation" })).toBeVisible();
  await page.clock.runFor(100);
  const initial = await print(page);
  expect(initial).toBeGreaterThan(0);
  await page.clock.runFor(800);
  expect(await print(page)).toBe(initial);
  await hero.getByRole("button", { name: /^Rotate knot/ }).press("ArrowLeft");
  await expect
    .poll(async () => {
      await page.clock.runFor(32);
      return print(page);
    })
    .not.toBe(initial);
  const turned = await print(page);
  await page.clock.runFor(600);
  expect(await print(page)).toBe(turned);
});
