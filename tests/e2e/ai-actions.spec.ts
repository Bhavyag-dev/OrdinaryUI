import { expect, test, type Page } from "@playwright/test";

const trigger = (page: Page) => page.getByRole("button", { name: "Copy for AI" });
const action = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });

test("preview actions fit narrow screens and the menu stays inside the viewport", async ({
  page,
}) => {
  await page.goto("/components/prompt-blend");
  for (const width of [280, 320, 490, 780, 800, 1024]) {
    await page.setViewportSize({ width, height: 620 });
    const toolbar = page.locator(".preview-toolbar");
    expect(await toolbar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const tabs = await toolbar.getByRole("tablist").boundingBox();
    const toggle = await trigger(page).boundingBox();
    expect(Math.abs(tabs!.y - toggle!.y)).toBeLessThan(3);
    expect(tabs!.x + tabs!.width).toBeLessThanOrEqual(toggle!.x);
    await trigger(page).click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(action(page, "Open in v0")).toBeAttached();
    await page.keyboard.press("End");
    await expect(action(page, "Open in v0")).toBeInViewport();
    const rect = await menu.boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
  }
});

async function copy(page: Page, name: string) {
  await trigger(page).click();
  await action(page, name).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger(page)).toHaveText("Copied");
  return page.evaluate(() => navigator.clipboard.readText());
}

test("the four copy actions use the current example, source and package manager", async ({
  page,
  request,
}) => {
  // Avoid depending on OS clipboard permissions or clobbering the user's clipboard.
  await page.addInitScript(() => {
    let contents = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          contents = text;
        },
        readText: async () => contents,
      },
    });
  });
  await page.goto("/components/mechanical-dial");
  await page.getByRole("button", { name: "Temperature", exact: true }).click();
  await page.getByRole("button", { name: "Customize" }).click();
  await page.getByLabel("Label", { exact: true }).fill('Hot & "cold"');
  await page.getByRole("slider", { name: /Starting value/ }).press("ArrowRight");
  await page.getByRole("button", { name: "pnpm", exact: true }).click();
  const command = `pnpm dlx shadcn@latest add ${new URL(page.url()).origin}/r/mechanical-dial.json`;
  expect(await copy(page, "Copy install command")).toBe(command);
  const prompt = await copy(page, "Copy prompt");
  expect(prompt).toContain(command);
  expect(prompt).toContain("mechanical-dial.tsx");
  expect(prompt).toContain('"value":22.5');
  expect(prompt).toContain(JSON.stringify('Hot & "cold"'));

  const example = await copy(page, "Copy configured code");
  expect(example).toContain('from "@/components/ui/mechanical-dial"');
  expect(example).toContain('label={"Hot & \\"cold\\""}');
  expect(example).toContain("value={22.5}");
  await page.getByRole("button", { name: "Copy customized example" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(example);

  await page.getByRole("tab", { name: "Code" }).click();
  const item = await (await request.get("/r/mechanical-dial.json")).json();
  expect(await copy(page, "Copy component source")).toBe(item.files[0].content);
  await expect(page.getByRole("tab", { name: "Code" })).toHaveAttribute("aria-selected", "true");
});

test("assistant links carry the selected JavaScript settings without sending a request on open", async ({
  page,
  context,
}) => {
  const outgoing: string[] = [];
  // Do not send a prompt to an external service, even if navigation regresses.
  await context.route(/^https:\/\/(cursor\.com|chatgpt\.com|claude\.ai|v0\.app)\//, (route) => {
    outgoing.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "Received" });
  });
  const left = "Île & 20% + #1";
  await page.goto("/components/prompt-blend?weight=31&left=" + encodeURIComponent(left));
  await trigger(page).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem")).toHaveCount(8);
  await expect(menu.getByText("JSX", { exact: true })).toBeVisible();
  for (const [name, base, key] of [
    ["Cursor", "https://cursor.com/link/prompt", "text"],
    ["ChatGPT", "https://chatgpt.com/", "q"],
    ["Claude", "https://claude.ai/new", "q"],
    ["v0", "https://v0.app/chat", "q"],
  ]) {
    const link = action(page, "Open in " + name);
    const url = new URL((await link.getAttribute("href"))!);
    expect(url.origin + url.pathname).toBe(base);
    expect([...url.searchParams.keys()]).toEqual([key]);
    const text = url.searchParams.get(key)!;
    expect(text).toContain("JavaScript");
    expect(text).toContain("/packages/registry/src/prompt-blend.jsx");
    expect(text).toContain("/apps/site/examples/prompt-blend.jsx");
    expect(text).toContain(left);
    expect(text).toContain('"weight":31');
    if (name === "Cursor") expect(text).toContain("shadcn@latest add");
    else expect(text).not.toContain(new URL(page.url()).origin);
    await expect(link).toHaveAttribute("rel", /noreferrer/);
  }
  expect(outgoing).toEqual([]);
  const popup = page.waitForEvent("popup");
  await action(page, "Open in Cursor").click();
  const opened = await popup;
  expect(outgoing).toHaveLength(1);
  expect(outgoing[0]).toMatch(/^https:\/\/cursor\.com\/link\/prompt\?text=/);
  await opened.close();
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("slider", { name: left + " weight" })).toHaveValue("31");
});

test("keyboard selection, Escape and denied clipboard access leave a usable preview", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.goto("/components/image-compare?position=67");
  const button = trigger(page);
  await button.focus();
  await page.keyboard.press("ArrowDown");
  await expect(action(page, "Copy prompt")).toBeFocused();
  await page.keyboard.press("End");
  await expect(action(page, "Open in v0")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(action(page, "Copy prompt")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(action(page, "Copy configured code")).toBeFocused();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Copy for AI" });
  const text = dialog.getByRole("textbox");
  await expect(text).toBeFocused();
  await expect(text).toHaveValue(/position=\{67\}/);
  expect(
    await text.evaluate(
      (el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
    ),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
  await expect(page.getByRole("slider", { name: "Compare images" })).toHaveValue("67");
});
