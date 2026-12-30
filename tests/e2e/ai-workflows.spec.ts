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
