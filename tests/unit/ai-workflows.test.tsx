import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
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
