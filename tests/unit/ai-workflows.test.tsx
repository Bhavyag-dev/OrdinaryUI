import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import {
  AgentSchedule,
  agentCron,
  type AgentPlan,
} from "../../packages/registry/src/agent-schedule";
import { AutomationBuilder } from "../../packages/registry/src/automation-builder";
import { ContextChat, type ChatRequest } from "../../packages/registry/src/context-chat";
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

test("chat ignores late replies from other sources and preserves drafts across stops and retries", async () => {
  const requests: (ChatRequest & { resolve: (text: string) => void })[] = [];
  const ask = (input: ChatRequest) =>
    new Promise<string>((resolve) => requests.push({ ...input, resolve }));
  const { unmount } = render(
    <ContextChat
      sources={[
        { id: "a", label: "Alpha", suggestions: ["Who?"] },
        { id: "b", label: "Beta" },
      ]}
      onAsk={ask}
    />,
  );
  const source = screen.getByRole("combobox") as HTMLSelectElement;
  const draft = screen.getByRole("textbox") as HTMLTextAreaElement;
  const log = screen.getByRole("log");
  fireEvent.change(draft, { target: { value: "Draft A" } });
  fireEvent.click(button("Who?"));
  expect(requests[0].source).toBe("a");
  fireEvent.change(source, { target: { value: "b" } });
  expect(requests[0].signal.aborted).toBe(true);
  fireEvent.change(draft, { target: { value: "Draft B" } });
  await act(async () => requests[0].resolve("Stale"));
  expect(log.textContent).not.toContain("Stale");
  fireEvent.change(source, { target: { value: "a" } });
  expect(draft.value).toBe("Draft A");
  fireEvent.click(button("Retry"));
  expect(requests[1].messages).toEqual([{ role: "user", text: "Who?" }]);
  await act(async () => requests[1].resolve("Nina"));
  expect(log.textContent).toContain("Nina");
  expect(draft.value).toBe("Draft A");
  fireEvent.click(button("Send message"));
  expect(requests[2].messages).toEqual([
    { role: "user", text: "Who?" },
    { role: "assistant", text: "Nina" },
    { role: "user", text: "Draft A" },
  ]);
  fireEvent.click(button("Clear conversation"));
  await act(async () => requests[2].resolve("Stale"));
  expect(log.textContent).toBe("Ask about Alpha.");
  fireEvent.change(source, { target: { value: "b" } });
  expect(draft.value).toBe("Draft B");
  fireEvent.click(button("Send message"));
  unmount();
  expect(requests[3].signal.aborted).toBe(true);
});

test("replacing the selected source from outside chat cancels work and releases the new composer", async () => {
  const pending: { signal: AbortSignal; resolve: (value: string) => void }[] = [];
  const a = { id: "a", label: "First", suggestions: ["Ask A"] };
  const b = { id: "b", label: "Second", suggestions: ["Ask B"] };
  const ask = ({ signal }: ChatRequest) =>
    new Promise<string>((resolve) => pending.push({ signal, resolve }));
  const { rerender } = render(<ContextChat sources={[a, b]} onAsk={ask} />);
  fireEvent.click(button("Ask A"));
  rerender(<ContextChat sources={[b]} onAsk={ask} />);
  expect(pending[0].signal.aborted).toBe(true);
  fireEvent.click(button("Ask B"));
  await act(async () => pending[1].resolve("Current"));
  await act(async () => pending[0].resolve("Late"));
  expect(screen.getByRole("log").textContent).toContain("Current");
  expect(screen.getByRole("log").textContent).not.toContain("Late");
  rerender(<ContextChat sources={[a, b]} onAsk={ask} />);
  expect(screen.getByRole("status").textContent).toBe("Reply stopped");
});

test("chat recovers from a broken stream with a single copy of the question", async () => {
  let fail = true;
  render(
    <ContextChat
      sources={[{ id: "note", label: "Note", suggestions: ["Question"] }]}
      onAsk={async function* () {
        yield "Part";
        if (fail) throw Error("Connection closed");
        yield " two";
      }}
    />,
  );
  await act(async () => {
    fireEvent.click(button("Question"));
  });
  expect(screen.getByRole("status").textContent).toBe("No reply");
  fail = false;
  await act(async () => {
    fireEvent.click(button("Retry"));
  });
  expect(screen.getByRole("status").textContent).toBe("Part two");
  expect(screen.getByRole("log").textContent?.match(/Question/g)).toHaveLength(1);
});

test("UTC schedules normalize clock bounds, skip duplicates and never run on an empty selection", () => {
  const plan: AgentPlan = { enabled: true, days: [1, 2, 3, 4, 5], minute: 507 };
  expect(agentCron(plan)).toBe("30 8 * * 1-5");
  expect(agentCron({ ...plan, days: [6, 0, 6], minute: 1439 })).toBe("45 23 * * 0,6");
  expect(agentCron({ ...plan, days: [5, 6, 0, 1, 2, 3, 4], minute: -5 })).toBe("0 0 * * *");
  expect(agentCron({ ...plan, days: [5, 4, 1, 2, 0], minute: 90 })).toBe("30 1 * * 0-2,4-5");
  expect(agentCron({ ...plan, days: [] })).toBeNull();
  expect(agentCron({ ...plan, enabled: false })).toBeNull();
});

test("controlled schedule reports the next plan and waits for the owner to accept changes", () => {
  const plan: AgentPlan = { enabled: true, days: [0], minute: 540 };
  const change = vi.fn();
  const { rerender } = render(<AgentSchedule value={plan} onChange={change} />);
  const cron = screen.getByLabelText("UTC cron expression") as HTMLInputElement;
  fireEvent.click(button("Monday"));
  const next = { ...plan, days: [1, 0] as const };
  expect(change).toHaveBeenLastCalledWith(next, "0 9 * * 0-1");
  expect(cron.value).toBe("0 9 * * 0");
  rerender(<AgentSchedule value={next} onChange={change} />);
  expect(cron.value).toBe("0 9 * * 0-1");
  fireEvent.click(screen.getByRole("switch"));
  expect(change).toHaveBeenLastCalledWith({ ...next, enabled: false }, null);
  expect(cron.value).toBe("0 9 * * 0-1");
});

test("automation passes output along the selected path and retries only the failed step", async () => {
  const original = vi.fn(() => "original");
  const read = vi.fn(() => "Tuesday");
  const transform = vi.fn(async (text: string) => text.toUpperCase());
  const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue("Saved");
  const change = vi.fn();
  render(
    <AutomationBuilder
      triggers={[
        { id: "one", label: "Email", run: original },
        { id: "two", label: "Form", run: read },
      ]}
      actions={[{ id: "upper", label: "Capitalize", run: transform }]}
      destinations={[{ id: "out", label: "Note", run: save }]}
      onChange={change}
    />,
  );
  fireEvent.change(screen.getByRole("combobox", { name: "Trigger" }), { target: { value: "two" } });
  expect(change).toHaveBeenCalledWith({ trigger: "two", action: "upper", destination: "out" });
  expect(read).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(button("Test run"));
  });
  expect(screen.getByRole("status").textContent).toBe("Save failed");
  expect(transform).toHaveBeenCalledWith("Tuesday", expect.any(AbortSignal));
  expect(save).toHaveBeenCalledWith("TUESDAY", expect.any(AbortSignal));
  await act(async () => {
    fireEvent.click(button("Retry step"));
  });
  expect(screen.getByRole("status").textContent).toContain("Saved");
  expect(original).not.toHaveBeenCalled();
  expect(read).toHaveBeenCalledTimes(1);
  expect(transform).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenLastCalledWith("TUESDAY", expect.any(AbortSignal));
});

test("a stopped, replaced or unmounted automation never advances to the next step", async () => {
  const requests: { signal: AbortSignal; resolve: (text: string) => void }[] = [];
  const trigger = {
    id: "one",
    label: "Email",
    run: (signal: AbortSignal) =>
      new Promise<string>((resolve) => requests.push({ signal, resolve })),
  };
  const action = { id: "parse", label: "Extract", run: vi.fn(() => "unused") };
  const output = { id: "note", label: "Notes", run: vi.fn(() => "unused") };
  const flow = (available: boolean) => (
    <AutomationBuilder
      triggers={available ? [trigger] : []}
      actions={[action]}
      destinations={[output]}
    />
  );
  const { rerender, unmount } = render(flow(true));
  fireEvent.click(button("Test run"));
  fireEvent.click(button("Stop"));
  expect(requests[0].signal.aborted).toBe(true);
  fireEvent.click(button("Test run"));
  await act(async () => requests[0].resolve("Stale"));
  expect(screen.getByRole("status").textContent).toBe("Reading input…");
  rerender(flow(false));
  expect(requests[1].signal.aborted).toBe(true);
  rerender(flow(true));
  fireEvent.click(button("Test run"));
  unmount();
  expect(requests[2].signal.aborted).toBe(true);
  await act(async () => {
    requests[1].resolve("Old");
    requests[2].resolve("Late");
  });
  expect(action.run).not.toHaveBeenCalled();
  expect(output.run).not.toHaveBeenCalled();
});
