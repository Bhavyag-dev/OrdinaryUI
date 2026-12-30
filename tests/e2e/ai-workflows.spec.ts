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

test("keyboard controls stop the workflow and run an edited recipe", async ({ page }) => {
  await page.goto("/demo/automation-builder?delay=400&title=Keyboard+flow");
  await expect(page.getByText("Keyboard flow")).toBeVisible();
  const builder = page.getByRole("region", { name: "Automation builder" });
  const trigger = builder.getByRole("button", { name: /^Trigger ·/ });
  const run = builder.getByRole("button", { name: "Test run" });
  await run.press("Enter");
  await expect(trigger).toBeDisabled();
  await builder.getByRole("button", { name: "Stop" }).press("Space");
  await expect(builder.getByRole("status")).toHaveText("Stopped");
  await trigger.press("Enter");
  await expect(page.getByRole("menuitem", { name: /^Email/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: /^Form/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(builder).toContainText("Arun will schedule a demo for 40 seats by Monday.");
  await builder.getByRole("button", { name: /^AI action · Task/ }).click();
  await page.getByRole("menuitem", { name: /^Priority/ }).click();
  await builder.getByRole("button", { name: /^Destination/ }).click();
  await page.getByRole("menuitem", { name: /^JSON/ }).click();
  await run.click();
  await expect(builder.getByRole("status")).toContainText("Test passed");
  await expect(builder.locator("p")).toHaveText('{"result":"High · Arun · Monday"}');
  await expect(trigger).toBeEnabled();
  await builder.getByRole("button", { name: "Run log" }).click();
  const steps = builder.getByRole("listitem");
  await expect(steps).toHaveCount(6);
  await expect(steps.nth(1)).toContainText("High");
  await expect(steps.nth(2)).toContainText("Arun");
  await expect(steps.nth(3)).toContainText("Monday");
});

test("a failed save can retry the merged output and editing clears old results", async ({
  page,
}) => {
  await page.goto("/components/automation-builder?variant=Retry&delay=300");
  const builder = page.getByRole("region", { name: "Automation builder" });
  await builder.getByRole("button", { name: "Test run" }).click();
  await expect(builder.getByRole("status")).toHaveText("Save failed");
  await expect(builder.locator("p")).toHaveText("Arun · Peak Studio · Monday");
  await builder.getByRole("button", { name: "Run log" }).click();
  await expect(builder.getByRole("listitem").last()).toContainText("Failed");
  await builder.getByRole("button", { name: "Retry step" }).click();
  await expect(builder.locator("p")).toHaveText('{"result":"Arun · Peak Studio · Monday"}');
  await expect(builder.getByRole("listitem").last()).toContainText("Done");
  await builder.getByRole("button", { name: /^Trigger/ }).click();
  await page.getByRole("menuitem", { name: /^Email/ }).click();
  await expect(builder.getByRole("status")).toHaveText("Sample input");
  await expect(builder).not.toContainText("Arun");
});

test("adding, reordering and removing actions updates history, copied code and the standalone demo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let data = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(text: string) {
          data = text;
        },
        async readText() {
          return data;
        },
      },
    });
  });
  await page.goto("/components/automation-builder");
  const flow = page.getByRole("region", { name: "Automation builder" });
  const button = (name: RegExp | string) => flow.getByRole("button", { name });
  const item = (name: RegExp | string) => page.getByRole("menuitem", { name });
  const actions = button(/^AI action ·/);
  await expect(actions).toHaveCount(3);
  await button("Add step").click();
  await item(/^Priority/).click();
  await expect(actions).toHaveCount(4);
  await button(/^AI action · Priority/).press("Enter");
  await item("Move up").press("Enter");
  await expect(actions.nth(2)).toContainText("Priority");
  await expect(actions.nth(2)).toBeFocused();
  await actions.nth(1).click();
  await item("Remove step").click();
  await expect(actions).toHaveCount(3);
  await expect(button("Add step")).toBeFocused();
  for (const action of ["Undo edit", "Redo edit"]) {
    if (await button(action).isVisible()) await button(action).click();
    else {
      await button("Add step").click();
      await item(action).click();
    }
    await expect(actions).toHaveCount(action === "Undo edit" ? 4 : 3);
  }
  expect(new URL(page.url()).searchParams.get("steps")).toBe("Task,Priority,Due date");
  await page.getByRole("button", { name: "Customize", exact: true }).click();
  await page.getByRole("button", { name: "Copy customized example" }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('steps={"Task,Priority,Due date"}');
  await page.getByRole("link", { name: "Open standalone demo" }).click();
  await expect(page).toHaveURL(/\/demo\/automation-builder/);
  await expect(actions.nth(1)).toContainText("Priority");
  await expect(button(/^AI action · Owner/)).toHaveCount(0);
  await page.getByRole("button", { name: "Support", exact: true }).click();
  await expect(actions).toHaveCount(4);
  await expect(button(/^Trigger · Ticket/)).toBeVisible();
  await expect(button(/^Destination · Issue/)).toBeVisible();
});

test("removing the last branch bypasses the merge and adding an action restores it", async ({
  page,
}) => {
  await page.goto("/demo/automation-builder?steps=Owner,Priority&combine=Fields&delay=300");
  const builder = page.getByRole("region", { name: "Automation builder" });
  await builder.getByRole("button", { name: /^AI action · Priority/ }).click();
  await page.getByRole("menuitem", { name: "Remove step" }).click();
  await expect(builder.getByRole("button", { name: /^Merge ·/ })).toHaveCount(0);
  await builder.getByRole("button", { name: "Test run" }).click();
  await expect(builder.locator("p")).toHaveText("Mira");
  await builder.getByRole("button", { name: "Add step" }).click();
  await page.getByRole("menuitem", { name: /^Due date/ }).click();
  await expect(builder.getByRole("button", { name: /^Merge · Fields/ })).toBeVisible();
  await expect(builder.getByRole("status")).toHaveText("Sample input");
  await builder.getByRole("button", { name: "Test run" }).click();
  await expect(builder.locator("p")).toHaveText("Owner — Mira Due date — Friday");
});

test("workflow connectors carry progress and respect reduced motion", async ({ page }) => {
  await page.clock.install();
  await page.goto("/demo/automation-builder?delay=1000");
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  const builder = page.getByRole("region", { name: "Automation builder" });
  await builder.getByRole("button", { name: "Test run" }).click();
  await page.clock.runFor(980);
  await expect(builder.getByRole("status")).toHaveText("Processing…");
  const wire = builder.locator("path[stroke-dashoffset]").first();
  if (await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    await expect(wire).toHaveCount(0);
    await expect(builder.getByRole("status").locator("svg")).toHaveCSS("animation-name", "none");
  } else {
    await expect(wire).toBeAttached();
    const offset = await wire.getAttribute("stroke-dashoffset");
    await page.clock.runFor(230);
    expect(await wire.getAttribute("stroke-dashoffset")).not.toBe(offset);
  }
  await page.clock.runFor(3600);
  await expect(builder.getByRole("status")).toContainText("Test passed");
  await expect(wire).toHaveCount(0);
});

test("the writing indicator moves while chat streams and stays still with reduced motion", async ({
  page,
}) => {
  await page.clock.install();
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/demo/context-chat");
    if (reducedMotion === "no-preference")
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
    await page.getByRole("button", { name: "Who owns it?" }).click();
    const log = page.getByRole("log");
    const spin = () =>
      log
        .locator("svg")
        .last()
        .evaluate((node) => getComputedStyle(node).transform);
    await page.clock.runFor(120);
    const first = await spin();
    await page.clock.runFor(460);
    if (reducedMotion === "reduce") {
      expect(await spin()).toEqual(first);
      await expect(log).not.toContainText("Nina handles");
    } else {
      expect(await spin()).not.toEqual(first);
      await expect(log).toContainText("Nina handles");
    }
    await page.clock.runFor(1700);
    await expect(log).toContainText("first two hours.");
    await expect(page.getByRole("button", { name: "Stop response" })).toHaveCount(0);
  }
});
