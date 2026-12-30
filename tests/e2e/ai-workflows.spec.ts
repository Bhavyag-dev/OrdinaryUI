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
