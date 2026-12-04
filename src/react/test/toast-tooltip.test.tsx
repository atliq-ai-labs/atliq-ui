import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button, ToastProvider, Tooltip, useToast } from "../src";
import type { ToastOptions } from "../src";

// Testing Library only drains its async wrapper under fake timers when it detects `jest`; give it the shim.
function useFakeClock() {
  beforeEach(() => {
    vi.useFakeTimers();
    (globalThis as unknown as { jest?: unknown }).jest = { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) };
  });
  afterEach(() => {
    vi.useRealTimers();
    delete (globalThis as unknown as { jest?: unknown }).jest;
  });
}

function Trigger({ options, label = "Show" }: { options: ToastOptions; label?: string }) {
  const { toast } = useToast();
  return (
    <button type="button" onClick={() => toast(options)}>
      {label}
    </button>
  );
}

describe("Toast", () => {
  useFakeClock();
  const setup = () => userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });

  it("useToast throws outside a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    // React rethrows render errors on window; keep the test output quiet.
    const quiet = (event: ErrorEvent) => event.preventDefault();
    window.addEventListener("error", quiet);
    expect(() => renderHook(() => useToast())).toThrow(/ToastProvider/);
    window.removeEventListener("error", quiet);
  });

  it("renders a polite live region and a status toast", async () => {
    const user = setup();
    render(
      <ToastProvider>
        <Trigger options={{ message: "Agent saved." }} />
      </ToastProvider>,
    );
    const region = screen.getByRole("region", { name: "Notifications" });
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveClass("au-toasts");
    await user.click(screen.getByRole("button", { name: "Show" }));
    const toast = screen.getByRole("status");
    expect(toast).toHaveClass("au-toast");
    expect(toast).toHaveTextContent("Agent saved.");
    expect(region).toContainElement(toast);
  });

  it("auto-dismisses after 6 seconds", async () => {
    const user = setup();
    render(
      <ToastProvider>
        <Trigger options={{ message: "Saved" }} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show" }));
    act(() => {
      vi.advanceTimersByTime(5900);
    });
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("pauses while hovered and resumes with the remaining time", async () => {
    const user = setup();
    render(
      <ToastProvider>
        <Trigger options={{ message: "Saved" }} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show" }));
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    await user.hover(screen.getByRole("status"));
    act(() => {
      vi.advanceTimersByTime(20000);
    });
    expect(screen.getByRole("status")).toBeInTheDocument();
    await user.unhover(screen.getByRole("status"));
    act(() => {
      vi.advanceTimersByTime(1900);
    });
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("errors use role alert, are inverse and never auto-dismiss", async () => {
    const user = setup();
    render(
      <ToastProvider>
        <Trigger options={{ kind: "error", title: "Run failed", message: "The order service timed out.", undo: vi.fn() }} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show" }));
    const toast = screen.getByRole("alert");
    expect(toast).toHaveClass("au-toast--error");
    expect(toast).toHaveTextContent("Run failed");
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(120000);
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("Undo calls the callback and removes the toast", async () => {
    const user = setup();
    const undo = vi.fn();
    render(
      <ToastProvider>
        <Trigger options={{ message: "Run deleted.", undo }} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show" }));
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("duration 0 keeps a toast until dismissed, and at most five are shown", async () => {
    const user = setup();
    render(
      <ToastProvider>
        <Trigger options={{ message: "Sticky", duration: 0 }} />
      </ToastProvider>,
    );
    for (let i = 0; i < 7; i++) await user.click(screen.getByRole("button", { name: "Show" }));
    act(() => {
      vi.advanceTimersByTime(60000);
    });
    expect(screen.getAllByRole("status")).toHaveLength(5);
  });
});

describe("Tooltip", () => {
  useFakeClock();
  const setup = () => userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });

  it("shows on hover after the delay and hides on leave, wiring aria-describedby", async () => {
    const user = setup();
    render(
      <Tooltip content="Copy link">
        <button type="button">Copy</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "Copy" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await user.hover(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(260);
    });
    const tip = screen.getByRole("tooltip");
    expect(tip).toHaveTextContent("Copy link");
    expect(tip).toHaveClass("au-tooltip");
    expect(trigger).toHaveAttribute("aria-describedby", tip.id);
    expect(tip.parentElement).toBe(document.body);
    await user.unhover(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).not.toHaveAttribute("aria-describedby");
  });

  it("leaving before the delay cancels it", async () => {
    const user = setup();
    render(
      <Tooltip content="Quick" delay={500}>
        <button type="button">A</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole("button"));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    await user.unhover(screen.getByRole("button"));
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows on keyboard focus immediately, and Escape hides it", async () => {
    const user = setup();
    render(
      <Tooltip content="Runs the agent">
        <Button>Run</Button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.getByRole("button", { name: "Run" })).toHaveFocus();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Runs the agent");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("hides on blur and never shows when disabled", async () => {
    const user = setup();
    const { rerender } = render(
      <Tooltip content="Tip">
        <button type="button">A</button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    rerender(
      <Tooltip content="Tip" disabled>
        <button type="button">A</button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("keeps the child's own handlers and aria-describedby", async () => {
    const user = setup();
    const onMouseEnter = vi.fn();
    render(
      <>
        <span id="hint">Existing hint</span>
        <Tooltip content="Tip">
          <button type="button" aria-describedby="hint" onMouseEnter={onMouseEnter}>
            A
          </button>
        </Tooltip>
      </>,
    );
    await user.hover(screen.getByRole("button"));
    expect(onMouseEnter).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole("button").getAttribute("aria-describedby")?.split(" ")).toContain("hint");
  });
});
