import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { WorkflowRouter } from "../../packages/registry/src/workflow-router";

const button = (name: string) => screen.getByRole("button", { name });
const flow = {
  inputs: [
    { id: "one", label: "First" },
    { id: "two", label: "Second" },
  ],
  branches: [
    { id: "reply", label: "Reply" },
    { id: "review", label: "Review" },
  ],
} as const;

test("only the latest workflow run can choose a destination, even if a classifier ignores abort", async () => {
  const responses: { signal: AbortSignal; finish: (branch: string) => void }[] = [];
  const route = vi.fn(
    (_id: string, signal: AbortSignal) =>
      new Promise<string>((finish) => responses.push({ signal, finish })),
  );
  const { unmount } = render(<WorkflowRouter {...flow} onRoute={route} />);
  const status = screen.getByRole("status");
  expect(route).not.toHaveBeenCalled();
  fireEvent.click(button("Run First"));
  fireEvent.click(button("Run Second"));
  expect(responses[0].signal.aborted).toBe(true);
  await act(async () => responses[1].finish("review"));
  await act(async () => responses[0].finish("reply"));
  expect(status.textContent).toContain("Routed to Review");
  fireEvent.click(button("Run First"));
  fireEvent.click(button("Stop First"));
  expect(responses[2].signal.aborted).toBe(true);
  await act(async () => responses[2].finish("reply"));
  expect(status.textContent).toBe("Ready");
  fireEvent.click(button("Run Second"));
  unmount();
  expect(responses[3].signal.aborted).toBe(true);
});

test("a stored result does no work, and a failed or unknown route can be retried", async () => {
  const route = vi
    .fn()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce("obsolete")
    .mockResolvedValue("reply");
  render(
    <WorkflowRouter {...flow} initialResult={{ input: "one", branch: "review" }} onRoute={route} />,
  );
  const status = screen.getByRole("status");
  expect(route).not.toHaveBeenCalled();
  expect(status.textContent).toContain("Routed to Review");
  for (const text of ["Failed", "Failed", "Routed to Reply"]) {
    await act(async () => {
      fireEvent.click(button("Run First"));
    });
    expect(status.textContent).toContain(text);
  }
});
