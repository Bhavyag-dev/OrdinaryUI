import { expect, test } from "@playwright/test";

test("the router switches branches, cancels and uses the requested preset", async ({ page }) => {
  await page.goto("/components/workflow-router?delay=600");
  const node = page.getByRole("region", { name: "Inbox triage" });
  const status = node.getByRole("status");
  await expect(status).toContainText("Routed to Reply");
  await node.getByRole("button", { name: "Run Double charge" }).click();
  await expect(status).toContainText("Routing");
  await expect(status).toContainText("Routed to Review");
  await node.getByRole("button", { name: "Run Order status" }).press("Enter");
  await node.getByRole("button", { name: "Stop Order status" }).press("Space");
  await expect(status).toHaveText("Ready");
  await page.getByRole("button", { name: "Feedback", exact: true }).click();
  const feedback = page.getByRole("region", { name: "Product feedback" });
  await feedback.getByRole("button", { name: "Run Save error" }).click();
  await expect(feedback.getByRole("status")).toContainText("Routed to Bugs");
  await page.getByRole("link", { name: "Open standalone demo" }).click();
  await expect(page).toHaveURL(/\/demo\/workflow-router\?variant=Feedback/);
  await expect(feedback.getByRole("status")).toHaveText("Ready");
});

test("chat streams, stops, retries, switches notes and preserves a multiline draft", async ({
  page,
}) => {
  await page.goto("/demo/context-chat");
  const chat = page.getByRole("region", { name: "Context chat" });
  const log = chat.getByRole("log");
  const composer = chat.getByRole("textbox");
  const source = chat.getByRole("combobox");
  await expect(log).toContainText("Friday");
  await composer.fill("What changed?");
  await composer.press("Shift+Enter");
  await composer.pressSequentially("Any blockers?");
  await chat.getByRole("button", { name: "Who owns it?" }).click();
  await expect(chat.getByRole("button", { name: "Stop response" })).toBeVisible();
  await composer.press("Escape");
  await expect(chat.getByRole("button", { name: "Retry" })).toBeVisible();
  await chat.getByRole("button", { name: "Retry" }).click();
  await expect(log).toContainText("first two hours.");
  await chat.getByRole("button", { name: "Show previous messages" }).click();
  await expect(log.getByText("When do we launch?")).toBeInViewport();
  await chat.getByRole("button", { name: "Show latest message" }).click();
  await expect(log.getByText("When do we launch?")).not.toBeInViewport();
  await expect(composer).toHaveValue("What changed?\nAny blockers?");
  await source.selectOption("design");
  await expect(log).not.toContainText("Nina");
  await expect(composer).toHaveValue("");
  await composer.fill("Who owns the toolbar?");
  await composer.press("Enter");
  await expect(log).toContainText("update the prototype.");
  await chat.getByRole("button", { name: "Clear conversation" }).click();
  await expect(log).toHaveText("Ask about Design review.");
  await source.selectOption("launch");
  await expect(composer).toHaveValue("What changed?\nAny blockers?");
  await composer.press("Enter");
  await expect(log).toContainText("mobile check before Thursday.");
  await expect(composer).toHaveValue("");
});

test("stopping with the mouse never submits the draft being composed", async ({ page }) => {
  await page.goto("/demo/context-chat");
  const chat = page.getByRole("region", { name: "Context chat" });
  await chat.getByRole("button", { name: "Any blockers?" }).click();
  await chat.getByRole("textbox").fill("Still typing");
  await chat.getByRole("button", { name: "Stop response" }).click();
  await expect(chat.getByRole("status")).toHaveText("Reply stopped");
  await expect(chat.getByRole("textbox")).toHaveValue("Still typing");
  await expect(chat.getByRole("log")).not.toContainText("Still typing");
});

test("schedule edits, copies and pauses a UTC job from the keyboard", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    });
  });
  await page.goto("/demo/agent-schedule");
  const time = page.getByRole("slider", { name: "Run time in UTC" });
  const active = page.getByRole("switch", { name: "Enable schedule" });
  const cron = page.getByLabel("UTC cron expression");
  await expect(cron).toHaveValue("30 8 * * 1-5");
  await time.press("ArrowRight");
  await expect(time).toHaveAttribute("aria-valuetext", "08:45 UTC");
  await page.getByRole("button", { name: "Saturday" }).press("Space");
  await expect(cron).toHaveValue("45 8 * * 1-6");
  const copy = page.getByRole("button", { name: "Copy cron expression" });
  await copy.press("Enter");
  await expect(copy).toHaveText("Copied");
  await expect(page.locator("body")).toHaveAttribute("data-copied", "45 8 * * 1-6");
  await active.press("Space");
  await expect(page.getByText("Schedule paused")).toBeVisible();
  await expect(cron).toHaveCount(0);
  await expect(copy).toHaveCount(0);
  await time.press("End");
  await active.press("Enter");
  await expect(cron).toHaveValue("45 23 * * 1-6");
  await time.press("Home");
  await expect(cron).toHaveValue("0 0 * * 1-6");
});

test("a Friday digest can be rescheduled and copied without clipboard permission", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new Error("Denied");
        },
      },
    });
  });
  await page.goto("/components/agent-schedule?variant=Evening");
  const job = page.getByRole("region", { name: "Weekly digest schedule" });
  const cron = job.getByLabel("UTC cron expression");
  await expect(cron).toHaveValue("0 20 * * 5");
  await job.getByRole("button", { name: "Friday" }).click();
  await expect(job.getByText("Choose at least one day")).toBeVisible();
  await expect(cron).toHaveCount(0);
  await job.getByRole("button", { name: "Sunday" }).click();
  await expect(cron).toHaveValue("0 20 * * 0");
  await job.getByRole("button", { name: "Copy cron expression" }).click();
  await expect(job.getByText("Copy manually")).toBeVisible();
  await expect(cron).toBeFocused();
  expect(
    await cron.evaluate((input: HTMLInputElement) =>
      input.value.slice(input.selectionStart!, input.selectionEnd!),
    ),
  ).toBe("0 20 * * 0");
  await job.getByRole("button", { name: "Saturday" }).click();
  await expect(cron).toHaveValue("0 20 * * 0,6");
  await expect(job.getByText("Copy manually")).toHaveCount(0);
});
