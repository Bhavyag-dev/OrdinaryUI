import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { SignalWindow } from "../../packages/registry/src/signal-window";
import { PaperReceipt } from "../../packages/registry/src/paper-receipt";
import { OverlapClock } from "../../packages/registry/src/overlap-clock";
import { RevisionRail } from "../../packages/registry/src/revision-rail";
import { PatchReview } from "../../packages/registry/src/patch-review";
import { AgentTrace } from "../../packages/registry/src/agent-trace";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const adjust = (label: string, value: number) =>
  fireEvent.change(screen.getByRole("slider", { name: label }), { target: { value } });

test("signal boundaries use a half-open interval and preserve a short negative peak", () => {
  const change = vi.fn();
  const samples = Array.from({ length: 500 }, (_, i) => (i === 121 ? -0.997 : 0.2));
  render(
    <SignalWindow samples={samples} duration={5} initialRange={[115, 122]} onChange={change} />,
  );
  expect(screen.getByRole("status").textContent).toContain("100%");
  adjust("Selection end", 121);
  expect(change).toHaveBeenLastCalledWith({ start: 115, end: 121, peak: 0.2 });
  adjust("Selection start", 120);
  expect(screen.getByRole("slider", { name: "Selection end" }).getAttribute("min")).toBe("121");
  fireEvent.click(button("Reset selection"));
  expect(change).toHaveBeenLastCalledWith({ start: 115, end: 122, peak: 0.997 });
});

test("the empty signal has no misleading handles", () => {
  render(<SignalWindow duration={1} samples={[]} />);
  expect(screen.queryByRole("slider")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("No samples");
});

test("local clocks follow a daylight-saving jump on the selected UTC day", () => {
  const change = vi.fn();
  render(
    <OverlapClock
      date="2026-03-08"
      zones={[{ label: "NYC", timeZone: "America/New_York", hours: [3, 6] }]}
      initialMinute={390}
      onChange={change}
    />,
  );
  expect(screen.getByText("01:30")).toBeDefined();
  fireEvent.click(button("Find overlap"));
  expect(screen.getByText("03:00")).toBeDefined();
  expect(change).toHaveBeenLastCalledWith("2026-03-08T07:00:00.000Z", true);
});

test("overnight schedules preserve the local day and half-hour offset", () => {
  render(
    <OverlapClock
      date="2026-04-10"
      initialMinute={1140}
      zones={[
        { label: "Kolkata", timeZone: "Asia/Kolkata", hours: [22, 3] },
        { label: "UTC", timeZone: "Etc/UTC", hours: [18, 24] },
      ]}
    />,
  );
  expect(screen.getByText("00:30")).toBeDefined();
  expect(screen.getByText("+1d")).toBeDefined();
  expect(screen.getByText("All available")).toBeDefined();
});

test("no shared half hour means there is no jump action", () => {
  render(
    <OverlapClock
      date="2026-04-10"
      zones={[
        { label: "NYC", timeZone: "America/New_York" },
        { label: "Tokyo", timeZone: "Asia/Tokyo" },
      ]}
    />,
  );
  expect(screen.getByText("No shared time today")).toBeDefined();
  expect(screen.queryByRole("button")).toBeNull();
});

test("receipt totals include quantities, discounts, and currency-specific minor units", () => {
  const props = {
    merchant: "Studio",
    reference: "043",
    items: [
      { label: "Pin", amount: 110, quantity: 3 },
      { label: "Discount", amount: -31 },
    ],
  };
  const { rerender } = render(<PaperReceipt {...props} />);
  expect(screen.getByText("$2.99")).toBeDefined();
  fireEvent.click(button("View 2 items"));
  expect(screen.getByText("3 × Pin")).toBeDefined();
  expect(screen.getByText("-$0.31")).toBeDefined();
  rerender(<PaperReceipt {...props} currency="JPY" />);
  expect(screen.getByText("¥299")).toBeDefined();
});

test("receipt arithmetic does not lose a cent on a large order", () => {
  render(
    <PaperReceipt
      merchant="Shop"
      reference="Order"
      items={[{ label: "Set", amount: Number.MAX_SAFE_INTEGER, quantity: 3 }]}
    />,
  );
  expect(screen.getByText("Total").parentElement?.textContent).toContain("$270,215,977,642,229.73");
});

test("the trace opens a failure, reports a rejected retry, and preserves focus", async () => {
  const user = userEvent.setup();
  const onRetry = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
  render(
    <AgentTrace
      steps={[
        { id: "a", status: "complete", label: "First", detail: "Ready" },
        { id: "b", status: "failed", label: "Second", detail: "Try again" },
        { id: "c", status: "pending", label: "Last", detail: "Waiting" },
      ]}
      onRetry={onRetry}
    />,
  );
  const step = button(/Second/);
  expect(step.getAttribute("aria-expanded")).toBe("true");
  await user.click(button("Retry"));
  expect(onRetry).toHaveBeenCalledWith("b");
  expect(await screen.findByRole("alert")).toBeDefined();
  expect(document.activeElement).toBe(step);
  await user.click(button("Retry"));
  expect(onRetry).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("previewing, restoring, and undoing are three distinct actions", async () => {
  const user = userEvent.setup();
  const restore = vi.fn();
  const revisions = ["draft", "working", "final"].map((id) => ({
    id,
    label: id,
    preview: <p>{id} art</p>,
  }));
  render(<RevisionRail revisions={revisions} onRestore={restore} />);
  await user.tab();
  await user.keyboard("{Home}");
  expect(screen.getByText("draft art")).toBeDefined();
  expect(restore).not.toHaveBeenCalled();
  await user.click(button("Restore"));
  expect(restore).toHaveBeenLastCalledWith("draft");
  await user.click(button("Undo"));
  expect(restore).toHaveBeenLastCalledWith("final");
  expect(screen.getByText("final art")).toBeDefined();
});

test("patch review preserves whitespace and permits changing earlier decisions", () => {
  const change = vi.fn();
  render(
    <PatchReview
      filename="sample.txt"
      parts={[
        "  ",
        { id: "a", before: "alpha", after: "ALPHA" },
        "\n",
        { id: "b", before: "beta", after: "BETA" },
        "\n",
      ]}
      onChange={change}
    />,
  );
  fireEvent.click(button("Apply"));
  expect(change).toHaveBeenLastCalledWith("  ALPHA\nbeta\n", ["a"]);
  fireEvent.click(button("Keep"));
  fireEvent.click(button("Previous change"));
  fireEvent.click(button("Keep"));
  fireEvent.click(button("Next change"));
  fireEvent.click(button("Apply"));
  expect(change).toHaveBeenLastCalledWith("  alpha\nBETA\n", ["b"]);
  fireEvent.click(button("Result"));
  expect((screen.getByLabelText("Merged result") as HTMLTextAreaElement).value).toBe(
    "  alpha\nBETA\n",
  );
});
