import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileTree } from "../src";
import type { FileTreeNode } from "../src";

const nodes: FileTreeNode[] = [
  {
    id: "order_status",
    label: "order_status",
    children: [
      { id: "agent.yaml", label: "agent.yaml", meta: "1.2 KB" },
      {
        id: "tools",
        label: "tools",
        children: [
          { id: "lookup_order.json", label: "lookup_order.json" },
          { id: "send_email.json", label: "send_email.json" },
        ],
      },
      { id: "prompts", label: "prompts", children: [{ id: "system.md", label: "system.md" }] },
    ],
  },
  { id: "README.md", label: "README.md" },
  { id: "docs", label: "docs", children: [] },
];

function item(name: string): HTMLElement {
  return screen.getByRole("treeitem", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });
}

describe("FileTree", () => {
  it("renders a labelled tree with levels, expansion state and a roving tabindex", () => {
    render(<FileTree aria-label="Project files" nodes={nodes} defaultExpandedIds={["order_status"]} />);
    const tree = screen.getByRole("tree", { name: "Project files" });
    expect(tree).toHaveClass("au-tree");
    expect(item("order_status")).toHaveAttribute("aria-expanded", "true");
    expect(item("order_status")).toHaveAttribute("aria-level", "1");
    expect(item("agent.yaml")).toHaveAttribute("aria-level", "2");
    expect(item("agent.yaml")).not.toHaveAttribute("aria-expanded");
    expect(item("tools")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("treeitem", { name: /lookup_order/ })).not.toBeInTheDocument();
    expect(within(item("order_status")).getAllByRole("group")).toHaveLength(1);
    const tabbable = screen.getAllByRole("treeitem").filter((el) => el.getAttribute("tabindex") === "0");
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(item("order_status"));
    expect(item("agent.yaml").style.getPropertyValue("--au-level")).toBe("1");
    expect(screen.getByText("1.2 KB")).toHaveClass("au-tree__meta");
  });

  it("clicking selects a file and toggles a folder, reporting both", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onToggle = vi.fn();
    render(<FileTree aria-label="Files" nodes={nodes} onSelect={onSelect} onToggle={onToggle} />);
    await user.click(screen.getByText("order_status"));
    expect(item("order_status")).toHaveAttribute("aria-expanded", "true");
    expect(onToggle).toHaveBeenCalledWith("order_status", true);
    expect(onSelect).toHaveBeenLastCalledWith("order_status", expect.objectContaining({ id: "order_status" }));
    await user.click(screen.getByText("agent.yaml"));
    expect(item("agent.yaml")).toHaveAttribute("aria-selected", "true");
    expect(item("order_status")).toHaveAttribute("aria-selected", "false");
    expect(item("agent.yaml")).toHaveFocus();
    await user.click(screen.getByText("order_status"));
    expect(item("order_status")).toHaveAttribute("aria-expanded", "false");
    expect(onToggle).toHaveBeenLastCalledWith("order_status", false);
  });

  it("ArrowDown and ArrowUp move through the visible items; Home and End jump", async () => {
    const user = userEvent.setup();
    render(<FileTree aria-label="Files" nodes={nodes} defaultExpandedIds={["order_status"]} />);
    await user.tab();
    expect(item("order_status")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("agent.yaml")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("tools")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(item("README.md")).toHaveFocus();
    await user.keyboard("{End}");
    expect(item("docs")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("docs")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(item("order_status")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(item("order_status")).toHaveFocus();
  });

  it("ArrowRight expands, then enters; ArrowLeft collapses, then goes to the parent", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<FileTree aria-label="Files" nodes={nodes} onToggle={onToggle} />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(item("order_status")).toHaveAttribute("aria-expanded", "true");
    expect(item("order_status")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(item("agent.yaml")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(item("tools")).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{ArrowRight}");
    expect(item("lookup_order.json")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(item("tools")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(item("tools")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowLeft}");
    expect(item("order_status")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(item("order_status")).toHaveAttribute("aria-expanded", "false");
    expect(onToggle).toHaveBeenCalledWith("tools", false);
  });

  it("Enter and Space select; on a folder they also toggle it", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<FileTree aria-label="Files" nodes={nodes} onSelect={onSelect} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(item("order_status")).toHaveAttribute("aria-selected", "true");
    expect(item("order_status")).toHaveAttribute("aria-expanded", "true");
    await user.keyboard(" ");
    expect(item("order_status")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowDown}");
    expect(item("README.md")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("README.md", expect.objectContaining({ id: "README.md" }));
    expect(item("README.md")).toHaveAttribute("aria-selected", "true");
    expect(item("order_status")).toHaveAttribute("aria-selected", "false");
  });

  it("* expands all sibling folders", async () => {
    const user = userEvent.setup();
    render(<FileTree aria-label="Files" nodes={nodes} defaultExpandedIds={["order_status"]} />);
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(item("tools")).toHaveFocus();
    await user.keyboard("*");
    expect(item("tools")).toHaveAttribute("aria-expanded", "true");
    expect(item("prompts")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("treeitem", { name: /system.md/ })).toBeInTheDocument();
  });

  it("typing letters jumps to a matching label", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<FileTree aria-label="Files" nodes={nodes} defaultExpandedIds={["order_status"]} />);
    await user.tab();
    await user.keyboard("p");
    expect(item("prompts")).toHaveFocus();
    // Letters typed in quick succession form a prefix: "pr" still matches prompts.
    await user.keyboard("r");
    expect(item("prompts")).toHaveFocus();
    unmount();

    render(<FileTree aria-label="Files" nodes={nodes} defaultExpandedIds={["order_status"]} />);
    await user.tab();
    await user.keyboard("r");
    expect(item("README.md")).toHaveFocus();
  });

  it("supports controlled selection and expansion", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [selected, setSelected] = useState<string | null>("README.md");
      const [expanded, setExpanded] = useState<string[]>([]);
      return (
        <>
          <FileTree
            aria-label="Files"
            nodes={nodes}
            selectedId={selected}
            onSelect={(id) => setSelected(id)}
            expandedIds={expanded}
            onToggle={(id, open) => setExpanded((list) => (open ? [...list, id] : list.filter((x) => x !== id)))}
          />
          <output aria-label="state">{`${selected}|${expanded.join(",")}`}</output>
        </>
      );
    }
    render(<Controlled />);
    expect(item("README.md")).toHaveAttribute("aria-selected", "true");
    expect(item("README.md")).toHaveAttribute("tabindex", "0");
    await user.click(screen.getByText("order_status"));
    expect(screen.getByLabelText("state")).toHaveTextContent("order_status|order_status");
  });

  it("an empty folder is expandable without children and disabled nodes cannot be selected", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <FileTree
        aria-label="Files"
        nodes={[
          { id: "empty", label: "empty", children: [] },
          { id: "locked", label: "locked.txt", disabled: true },
        ]}
        onSelect={onSelect}
      />,
    );
    await user.click(screen.getByText("empty"));
    expect(item("empty")).toHaveAttribute("aria-expanded", "true");
    expect(item("empty").querySelector("ul")).toBeInTheDocument();
    await user.click(screen.getByText("locked.txt"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(item("locked.txt")).toHaveAttribute("aria-disabled", "true");
  });
});
