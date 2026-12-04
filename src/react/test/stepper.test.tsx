import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProgressBar, Stepper, Timeline } from "../src";
import type { StepperStep } from "../src";

const steps: StepperStep[] = [
  { id: "ingest", label: "Ingest", meta: "0.4 s", status: "done" },
  { id: "parse", label: "Parse", meta: "1.2 s", status: "done" },
  { id: "chunk", label: "Chunk", status: "done" },
  { id: "embed", label: "Embed", status: "done" },
  { id: "index", label: "Index", meta: "running", status: "active" },
  { id: "retrieve", label: "Retrieve", status: "waiting" },
  { id: "rerank", label: "Re-rank", status: "pending", disabled: true },
  { id: "answer", label: "Answer", status: "failed" },
];

describe("Stepper", () => {
  it("renders eight numbered stages with state classes and a current step", () => {
    const { container } = render(<Stepper aria-label="Pipeline" steps={steps} />);
    expect(screen.getByRole("list", { name: "Pipeline" })).toHaveClass("au-stepper");
    const items = container.querySelectorAll("li.au-step");
    expect(items).toHaveLength(8);
    expect(items[0]).toHaveClass("is-done");
    expect(items[4]).toHaveClass("is-active");
    expect(items[5]).toHaveClass("is-waiting");
    expect(items[6]).toHaveClass("is-pending");
    expect(items[7]).toHaveClass("is-failed");
    expect(screen.getByText("05")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Index/ })).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("button", { name: /Ingest/ })).not.toHaveAttribute("aria-current");
  });

  it("selecting a stage sets aria-pressed on that one only", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Stepper aria-label="Pipeline" steps={steps} defaultSelectedId="chunk" onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: /Chunk/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /Embed/ }));
    expect(onSelect).toHaveBeenCalledWith("embed");
    expect(screen.getByRole("button", { name: /Embed/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Chunk/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("arrow keys move focus between stages (skipping disabled), Enter selects", async () => {
    const user = userEvent.setup();
    render(<Stepper aria-label="Pipeline" steps={steps} defaultSelectedId="ingest" />);
    await user.tab();
    expect(screen.getByRole("button", { name: /Ingest/ })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /Parse/ })).toHaveFocus();
    expect(screen.getByRole("button", { name: /Parse/ })).toHaveAttribute("aria-pressed", "false");
    await user.keyboard("{End}");
    expect(screen.getByRole("button", { name: /Answer/ })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: /Retrieve/ })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: /Ingest/ })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: /Answer/ })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: /Answer/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("uses a roving tabindex and announces each state", () => {
    render(<Stepper aria-label="Pipeline" steps={steps} defaultSelectedId="chunk" />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("tabindex"))).toEqual(["-1", "-1", "0", "-1", "-1", "-1", "-1", "-1"]);
    expect(screen.getByRole("button", { name: /Index.*In progress/ })).toBeInTheDocument();
  });
});

describe("Timeline", () => {
  it("renders events with status classes, badges and detail", () => {
    const { container } = render(
      <Timeline
        events={[
          { id: "1", time: "09:41:07", title: "Run started", status: "succeeded", body: "Input received" },
          { id: "2", time: "09:41:08", title: "Approval requested", status: "waiting", meta: <span>210 ms</span>, detail: <pre>payload</pre> },
          { id: "3", title: "Close the ticket" },
        ]}
      />,
    );
    const items = container.querySelectorAll("li.au-timeline__item");
    expect(items[0]).toHaveClass("au-timeline__item--succeeded");
    expect(items[1]).toHaveClass("au-timeline__item--waiting");
    expect(items[2]?.className).toBe("au-timeline__item");
    expect(screen.getByText("Succeeded")).toHaveClass("au-badge--succeeded", "au-badge--sm");
    expect(screen.getByText("Waiting")).toBeInTheDocument();
    expect(screen.getByText("210 ms")).toBeInTheDocument();
    expect(screen.getByText("payload")).toBeInTheDocument();
    expect(screen.getByText("Input received")).toHaveClass("au-timeline__body");
  });

  it("showStatus={false} hides the badges", () => {
    render(<Timeline showStatus={false} events={[{ id: "1", title: "Done", status: "succeeded" }]} />);
    expect(screen.queryByText("Succeeded")).not.toBeInTheDocument();
  });
});

describe("ProgressBar", () => {
  it("exposes progressbar semantics and the custom property", () => {
    render(<ProgressBar value={62} label="Indexing" showValue active />);
    const bar = screen.getByRole("progressbar", { name: /Indexing/ });
    expect(bar).toHaveAttribute("aria-valuenow", "62");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveStyle("--au-progress: 62%");
    expect(bar).toHaveClass("au-progress--active");
    expect(screen.getByText("62%")).toBeInTheDocument();
  });

  it("is indeterminate without a value and clamps out-of-range values", () => {
    const { rerender } = render(<ProgressBar aria-label="Waiting" />);
    const bar = screen.getByRole("progressbar", { name: "Waiting" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveClass("au-progress--indeterminate");
    rerender(<ProgressBar aria-label="Waiting" value={250} solid size="sm" />);
    expect(screen.getByRole("progressbar")).toHaveStyle("--au-progress: 100%");
    expect(screen.getByRole("progressbar")).toHaveClass("au-progress--solid", "au-progress--sm");
  });
});
