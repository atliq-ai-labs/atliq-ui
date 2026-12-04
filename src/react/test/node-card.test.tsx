import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NODE_TYPES, NODE_TYPE_LABELS, NodeCard } from "../src";
import type { NodeType } from "../src";

describe("NodeCard", () => {
  it.each(NODE_TYPES)("type %s maps to its border class, glyph and label", (type: NodeType) => {
    const { container } = render(<NodeCard type={type} title={`Node ${type}`} subtitle="subtitle" />);
    const card = container.firstElementChild as HTMLElement;
    expect(card).toHaveClass("au-node", `au-node--${type}`);
    expect(card).toHaveAttribute("data-node-type", type);
    expect(container.querySelector(`.au-node__glyph.au-ic--node-${type}`)).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText(NODE_TYPE_LABELS[type])).toHaveClass("au-node__type");
    expect(screen.getByText(`Node ${type}`)).toHaveClass("au-node__title");
    expect(screen.getByText("subtitle")).toHaveClass("au-node__sub");
  });

  it("covers all six types", () => {
    expect([...NODE_TYPES].sort()).toEqual(["agent", "approval", "branch", "end", "llm", "tool"]);
  });

  it("shows the status as a small badge", () => {
    render(<NodeCard type="llm" title="Classify" status="running" />);
    expect(screen.getByText("Running")).toHaveClass("au-badge--running", "au-badge--sm", "au-node__status");
  });

  it("selected, executing and error states are classes plus ARIA", () => {
    const { rerender } = render(<NodeCard type="llm" title="A" />);
    const card = screen.getByRole("button", { name: /A/ });
    expect(card).toHaveAttribute("aria-pressed", "false");
    expect(card).not.toHaveClass("is-selected", "is-executing", "is-error");
    rerender(<NodeCard type="llm" title="A" selected executing error />);
    expect(card).toHaveAttribute("aria-pressed", "true");
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(card).toHaveClass("is-selected", "is-executing", "is-error");
  });

  it("Enter, Space and click activate; keys inside nested controls do not", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    render(<NodeCard type="tool" title="lookup_order" onActivate={onActivate} footer={<button type="button">Edit</button>} />);
    const card = screen.getByRole("button", { name: /lookup_order/ });
    await user.click(card);
    expect(onActivate).toHaveBeenCalledTimes(1);
    card.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onActivate).toHaveBeenCalledTimes(3);
    screen.getByRole("button", { name: "Edit" }).focus();
    await user.keyboard("{Enter}");
    // The keydown on the inner button is ignored by the card; only the button's own click bubbles up (once).
    expect(onActivate).toHaveBeenCalledTimes(4);
  });

  it("is focusable by Tab", async () => {
    const user = userEvent.setup();
    render(<NodeCard type="end" title="Send reply" />);
    await user.tab();
    expect(screen.getByRole("button", { name: /Send reply/ })).toHaveFocus();
  });

  it("renders default handles with inputs and outputs set to true", () => {
    const { container } = render(<NodeCard type="agent" title="Specialist" inputs outputs />);
    const handles = container.querySelector(".au-node__handles");
    expect(handles).toBeInTheDocument();
    expect(handles?.querySelector(".au-handle--in")).toBeInTheDocument();
    expect(handles?.querySelector(".au-handle--out")).toBeInTheDocument();
  });

  it("renders custom handle slots inside .au-node__handles", () => {
    const { container } = render(
      <NodeCard
        type="branch"
        title="Refund over 50?"
        inputs={<span data-testid="in" className="au-handle au-handle--in" />}
        outputs={
          <>
            <span data-testid="yes" className="au-handle au-handle--out" />
            <span data-testid="no" className="au-handle au-handle--bottom" />
          </>
        }
      />,
    );
    const handles = container.querySelector(".au-node__handles") as HTMLElement;
    expect(handles).toContainElement(screen.getByTestId("in"));
    expect(handles).toContainElement(screen.getByTestId("yes"));
    expect(handles).toContainElement(screen.getByTestId("no"));
  });

  it("has no handle container without slots", () => {
    const { container } = render(<NodeCard type="llm" title="Plain" />);
    expect(container.querySelector(".au-node__handles")).not.toBeInTheDocument();
  });
});
