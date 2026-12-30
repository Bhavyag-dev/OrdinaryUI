import { expect, test, type Page } from "@playwright/test";

function queue(page: Page) {
  const region = page.getByRole("region", { name: "Approval queue" });
  return {
    region,
    front: region.locator('[data-depth="0"]:not([inert])'),
    button: (name: string) => region.getByRole("button", { name, exact: true }),
  };
}

test("the visible card animates without deciding and respects changes to reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/demo/approval-stack");
  const { region, front, button } = queue(page);
  const line = front.locator("ellipse").first();
  const angle = () => line.evaluate((e: SVGGraphicsElement) => e.getCTM()!.b);
  await expect(line.locator("animateTransform")).toHaveCount(1);
  const start = await angle();
  await expect.poll(async () => Math.abs((await angle()) - start)).toBeGreaterThan(0.01);
  await expect(region.locator("[inert] animateTransform")).toHaveCount(0);
  await expect(button("Undo last decision")).toBeDisabled();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(region.locator("animateTransform")).toHaveCount(0);
  await button("Approve").click();
  await expect(front).toContainText("Publish release notes");
  await expect(region.locator("animateTransform")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(line.locator("animateTransform")).toHaveCount(1);
});

test("opposite exits can be undone while the original request is still moving", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/demo/approval-stack");
  const { region, front, button } = queue(page);
  await expect(front).toContainText("Merge pull request");
  const home = (await front.boundingBox())!;
  for (const action of ["Approve", "Skip"]) {
    const distance = await region.evaluate(async (root, label) => {
      const card = root.querySelector<HTMLElement>('[data-depth="0"]:not([inert])')!;
      const origin = card.getBoundingClientRect().left;
      const control = [...root.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === label,
      )!;
      control.click();
      // Reverse on a real frame as the card clears the stack, regardless of refresh rate.
      for (let i = 0; i < 50; i++) {
        await new Promise(requestAnimationFrame);
        if (!card.isConnected) break;
        const dx = card.getBoundingClientRect().left - origin;
        if (Math.abs(dx) > 16) {
          root.querySelector<HTMLButtonElement>('[aria-label="Undo last decision"]')!.click();
          return dx;
        }
      }
      return 0;
    }, action);
    expect(distance * (action === "Approve" ? 1 : -1)).toBeGreaterThan(16);
    await expect(button("Undo last decision")).toBeDisabled();
    await expect(front).toContainText("Merge pull request");
    await expect(front.locator("[data-verdict]")).toHaveCount(0);
    await expect
      .poll(async () => Math.abs((await front.boundingBox())!.x - home.x))
      .toBeLessThan(0.5);
    await expect(front.locator("span[aria-hidden]").first()).toHaveCSS("opacity", "1");
  }
});

async function swipe(page: Page, x: number, y: number, distance: number) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y + 2, { steps: 6 });
  await page.mouse.up();
}

test("short drags cancel, swipes decide and the controls stay put", async ({ page }) => {
  await page.goto("/demo/approval-stack");
  const { front, button } = queue(page);
  const box = (await front.boundingBox())!;
  const approve = button("Approve");
  const undo = button("Undo last decision");
  const action = (await approve.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await swipe(page, x, y, 22);
  await expect(undo).toBeDisabled();
  await expect.poll(async () => Math.abs((await front.boundingBox())!.x - box.x)).toBeLessThan(0.5);
  await swipe(page, x, y, 98);
  await expect(front).toContainText("Publish release notes");
  expect((await approve.boundingBox())!.y).toBeCloseTo(action.y);
  await swipe(page, x, y, -105);
  await expect(front).toContainText("Ship the new package");
  await approve.press("Enter");
  await expect(front).toContainText("All reviewed");
  await expect(front).toContainText("2 approved · 1 skipped");
  await expect(button("Review again")).toBeFocused();
  await undo.press("Space");
  await expect(front).toContainText("Ship the new package");
});

test("the buttons-only variant ignores dragging and supports keyboard review", async ({ page }) => {
  await page.goto("/demo/approval-stack?variant=Buttons+only&count=1");
  const { front, button } = queue(page);
  await expect(page.getByRole("button", { name: "Buttons only" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const box = (await front.boundingBox())!;
  await swipe(page, box.x + 50, box.y + 60, 120);
  await expect(front).toContainText("Merge pull request");
  await button("Skip").press("Space");
  await expect(front).toContainText("0 approved · 1 skipped");
  await expect(button("Review again")).toBeFocused();
  await button("Review again").press("Enter");
  await expect(button("Approve")).toBeFocused();
  await expect(front).toContainText("Merge pull request");
});
