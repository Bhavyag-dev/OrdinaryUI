import { test, expect, type Page } from "@playwright/test";
import { catalog, findItem, type Slug } from "../../packages/registry/catalog";

const home = (page: Page) =>
  page.getByRole("heading", { level: 1, name: /React components with character/ });

test("the home artwork changes ink independently and links to its background guide", async ({
  page,
}) => {
  await page.goto("/");
  await expect(home(page)).toBeVisible();
  await expect(page.getByRole("region", { name: "Component gallery" })).toHaveCount(0);
  const art = page.locator(".print-mountains img");
  await expect
    .poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  const inks = page.getByRole("group", { name: "Landscape ink" });
  const colors = new Set<string>();
  for (const ink of ["Cobalt", "Pine", "Cherry", "Graphite"]) {
    const button = inks.getByRole("button", { name: ink + " ink" });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(inks.getByRole("button", { pressed: true })).toHaveCount(1);
    const color = await button.evaluate(
      (node) => getComputedStyle(node, "::before").backgroundColor,
    );
    colors.add(color);
    await expect(page.locator(".print-mountains")).toHaveCSS("background-color", color);
    await expect(home(page).locator("em")).toHaveCSS("color", color);
    await expect(page.locator("html")).toHaveClass("light");
  }
  expect(colors.size).toBe(4);
  await page.getByRole("link", { name: "Cloud Range", exact: true }).click();
  await expect(page).toHaveURL("/backgrounds/cloud-range");
  await expect(page.getByRole("heading", { name: "Cloud Range", level: 1 })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "OrdinaryUI home" }).click();
  await expect(home(page)).toBeInViewport();
  await page.getByRole("link", { name: "Browse components" }).click();
  await expect(page).toHaveURL("/components");
  await expect(page.locator(".gallery-card")).toHaveCount(catalog.length);
});

test("the featured example, recording, guide and install command follow the same selection", async ({
  page,
}) => {
  await page.goto("/");
  const showcase = page.getByRole("region", { name: "Inside the library" });
  const choose = async (slug: Slug) => {
    const item = findItem(slug)!;
    const select = showcase.getByRole("combobox", { name: "Featured component" });
    if (await select.isVisible()) await select.selectOption({ label: item.name });
    else await showcase.getByRole("button", { name: new RegExp("^" + item.name) }).click();
    await expect(showcase.getByRole("region", { name: item.name + " preview" })).toBeVisible();
    await expect(showcase.getByRole("button", { name: `Watch ${item.name} demo` })).toBeVisible();
    await expect(showcase.getByRole("link", { name: "Open " + item.name })).toHaveAttribute(
      "href",
      "/components/" + slug,
    );
    await expect(showcase.locator(".command-line")).toContainText(
      `${new URL(page.url()).origin}/r/${slug}.json`,
    );
    await expect(showcase).toContainText(
      item.extension === "jsx" ? "JavaScript file" : "TypeScript file",
    );
  };
  await choose("automation-builder");
  await showcase.getByRole("button", { name: /^AI action · Task/ }).click();
  await page.getByRole("menuitem", { name: /^Priority/ }).click();
  await showcase.getByRole("button", { name: "Test run" }).click();
  await expect(
    showcase.getByRole("region", { name: "Automation builder", exact: true }).getByRole("status"),
  ).toContainText("Test passed. High · Mira · Friday");
  await choose("voice-transcript");
  await choose("approval-stack");
  await showcase.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(showcase.getByRole("button", { name: "Undo last decision" })).toBeEnabled();
  await choose("prompt-blend");
  await showcase.getByRole("button", { name: "pnpm", exact: true }).click();
  await expect(showcase.locator(".command-line")).toHaveText(
    /^pnpm dlx shadcn@latest add .*\/r\/prompt-blend\.json$/,
  );
  await showcase.getByRole("button", { name: "Watch Prompt Blend demo" }).click();
  const dialog = page.getByRole("dialog", { name: "Prompt Blend preview" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close preview" }).click();
  await choose("mechanical-dial");
  const dial = showcase.getByRole("slider", { name: "Volume" });
  await dial.press("ArrowUp");
  await expect(dial).toHaveValue("66");
  await choose("dither-form");
  await showcase.getByRole("button", { name: "Next form" }).click();
  await showcase.getByRole("link", { name: "Open Dither Form" }).click();
  await expect(page).toHaveURL("/components/dither-form?variant=Bloom");
  await expect(page.getByRole("button", { name: "Bloom", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the main menu works with a keyboard and clears filters when returning to Components", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 820 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main", exact: true });
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  const button = nav.getByRole("button", { name: "Browse component categories" });
  await button.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "All components" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await button.click();
  await page.getByRole("menuitem", { name: /^AI\b/ }).click();
  await expect(page).toHaveURL("/components?collection=ai");
  await expect(page.getByRole("button", { name: "AI", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button.click();
  await page.getByRole("menuitem", { name: /^Review\b/ }).click();
  await expect(page.locator(".gallery-card")).toHaveCount(
    catalog.filter((item) => item.collection === "Review").length,
  );
  await page.getByRole("button", { name: "List view" }).click();
  await page.getByRole("searchbox").fill("patch");
  await expect(page.locator(".component-list a")).toHaveCount(1);
  await nav.getByRole("link", { name: "Components" }).click();
  await expect(page).toHaveURL("/components");
  await expect(page.locator(".gallery-card")).toHaveCount(catalog.length);
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("patch");
  await expect(page.locator(".component-list a")).toHaveCount(1);
});

test("the mobile menu closes on Escape, outside interaction and navigation", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open menu" });
  const menu = page.getByRole("navigation", { name: "Mobile", exact: true });
  await toggle.click();
  await expect(menu.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Docs" }).press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.getByRole("button", { name: "Pine ink" }).click();
  await expect(menu).toBeHidden();
  await toggle.click();
  await menu.getByRole("link", { name: "Installation" }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL("/docs/installation");
  await toggle.click();
  await expect(menu.getByRole("link", { name: "Docs" })).toHaveAttribute(
    "aria-current",
    "location",
  );
  await menu.getByRole("link", { name: "Home" }).click();
  await expect(home(page)).toBeInViewport();
});

test("the mobile category shortcuts reveal counts and open a filtered gallery", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Mobile", exact: true });
  const categories = menu.getByRole("button", { name: "Browse component categories" });
  const count = catalog.filter((item) => item.collection === "Media").length;
  const media = menu.getByRole("link", { name: "Media " + count, exact: true });
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(categories).toHaveAttribute("aria-expanded", "false");
  await categories.click();
  await expect(categories).toHaveAttribute("aria-expanded", "true");
  await expect(media).toBeVisible();
  await categories.click();
  await expect(media).toBeHidden();
  await categories.press("Enter");
  await media.click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL("/components?collection=media");
  await expect(page.locator(".gallery-card")).toHaveCount(count);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(categories).toHaveAttribute("aria-expanded", "false");
  await menu.getByRole("link", { name: "Components", exact: true }).click();
  await expect(page.locator(".gallery-card")).toHaveCount(catalog.length);
});

test("both wordmarks return to the top without resetting the active homepage", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Cherry ink" }).click();
  for (const area of ["banner", "contentinfo"] as const) {
    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await expect(home(page)).not.toBeInViewport();
    await page.getByRole(area).getByRole("link", { name: "OrdinaryUI home" }).click();
    await expect(home(page)).toBeInViewport();
    await expect(page.getByRole("button", { name: "Cherry ink" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("main")).toBeFocused();
  }
});

test("the shared footer links to resources and returns to the top", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "llms.txt" })).toHaveAttribute("href", "/llms.txt");
  await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/Bhavyag-dev/OrdinaryUI",
  );
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect(home(page)).toBeInViewport();
  await footer.getByRole("link", { name: "Documentation" }).click();
  await expect(page).toHaveURL("/docs");
  await footer.getByRole("link", { name: "OrdinaryUI home" }).click();
  await expect(home(page)).toBeInViewport();
});

test("bookmarked filters and list view still open the complete catalog", async ({ page }) => {
  await page.goto("/?collection=review&view=list");
  await expect(page).toHaveURL("/components?collection=review&view=list");
  await expect(page.locator(".component-list a")).toHaveCount(
    catalog.filter((item) => item.collection === "Review").length,
  );
  await page.goto("/?view=list");
  await expect(page).toHaveURL("/components?view=list");
  await expect(page.getByRole("button", { name: "List view" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
