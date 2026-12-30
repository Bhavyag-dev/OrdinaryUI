import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { test, expect, vi } from "vitest";
import { ApprovalStack } from "../../packages/registry/src/approval-stack";
import { IntentButton } from "../../packages/registry/src/intent-button";
import { ContextBudget } from "../../packages/registry/src/context-budget";
import { MechanicalDial } from "../../packages/registry/src/mechanical-dial";
import { searchCatalog } from "../../packages/registry/catalog";

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("catalog matches tasks, tags and combined terms", () => {
  expect(searchCatalog("voluMe input")[0].slug).toBe("mechanical-dial");
  expect(searchCatalog("undo", "Review").map((item) => item.slug)).toEqual([
    "approval-stack",
    "revision-rail",
  ]);
  expect(searchCatalog("missingphrase")).toHaveLength(0);
});

test("snap fractional steps and stop at the last valid tick", () => {
  const change = vi.fn();
  render(
    <MechanicalDial min={-1} max={0.15} step={0.1} defaultValue={-0.1} onValueChange={change} />,
  );
  click("Increase Volume");
  click("Increase Volume");
  expect(change.mock.calls).toEqual([[0], [0.1]]);
  expect(
    (screen.getByRole("button", { name: "Increase Volume" }) as HTMLButtonElement).disabled,
  ).toBe(true);
});

test("a controlled dial emits without changing its prop", () => {
  const change = vi.fn();
  render(<MechanicalDial value={5} onValueChange={change} />);
  click("Decrease Volume");
  expect(change).toHaveBeenCalledWith(4);
  expect((screen.getByRole("slider") as HTMLInputElement).value).toBe("5");
});

test("verdict history includes undo and replay", () => {
  const change = vi.fn();
  render(
    <ApprovalStack
      items={[
        { id: "a", title: "First", detail: "A" },
        { id: "b", title: "Second", detail: "B" },
      ]}
      onChange={change}
    />,
  );
  click("Approve");
  click("Skip");
  expect(screen.getByText("All reviewed")).toBeDefined();
  click("Undo last decision");
  expect(change).toHaveBeenLastCalledWith([{ id: "a", verdict: "approved" }]);
  expect(screen.getByText("Second")).toBeDefined();
  click("Approve");
  click("Review again");
  expect(change).toHaveBeenLastCalledWith([]);
});

test("confirm, cancel and retry an action without losing its undo", async () => {
  const user = userEvent.setup();
  const commit = vi.fn().mockRejectedValueOnce(new Error("Busy")).mockResolvedValue(undefined);
  const undo = vi.fn().mockRejectedValueOnce(new Error("Busy")).mockResolvedValue(undefined);
  render(<IntentButton label="Archive" onCommit={commit} onUndo={undo} />);
  const button = screen.getByRole("button", { name: "Archive" });
  await user.click(button);
  await user.keyboard("{Escape}");
  expect(commit).not.toHaveBeenCalled();
  await user.click(button);
  await user.click(button);
  await screen.findByRole("button", { name: "Retry" });
  await user.click(button);
  await screen.findByRole("button", { name: "Done Undo" });
  await user.click(button);
  await screen.findByRole("button", { name: "Retry undo" });
  await user.click(button);
  await waitFor(() => expect(button.getAttribute("aria-label")).toBe("Archive"));
  expect(commit).toHaveBeenCalledTimes(2);
  expect(undo).toHaveBeenCalledTimes(2);
});

test("the budget preserves pinned sources when fitting and clearing", () => {
  const change = vi.fn();
  render(
    <ContextBudget
      sources={[
        { id: "a", label: "A", tokens: 10, required: true },
        { id: "b", label: "B", tokens: 12 },
        { id: "c", label: "C", tokens: 3 },
      ]}
      limit={16}
      onChange={change}
    />,
  );
  click("Fit to limit");
  expect(change).toHaveBeenLastCalledWith(["a", "c"], 13);
  click("Select all");
  expect(change).toHaveBeenLastCalledWith(["a", "b", "c"], 25);
});

test("a hard budget conflict never offers a false automatic fix", () => {
  render(
    <ContextBudget sources={[{ id: "a", label: "A", tokens: 10, required: true }]} limit={9} />,
  );
  expect(screen.getByRole("status").textContent).toContain("Required sources exceed limit");
  expect(screen.queryByRole("button", { name: "Fit to limit" })).toBeNull();
});
