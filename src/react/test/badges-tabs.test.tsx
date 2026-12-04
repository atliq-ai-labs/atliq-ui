import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Avatar, AvatarGroup, Badge, Chip, Kbd, KbdSeq, STATUS_LABELS, StatusBadge, Tab, TabList, TabPanel, Tabs, Tag, initialsOf } from "../src";
import type { StatusKey } from "../src";

describe("StatusBadge", () => {
  const cases: Array<[StatusKey, string]> = [
    ["running", "Running"],
    ["queued", "Queued"],
    ["waiting", "Waiting"],
    ["succeeded", "Succeeded"],
    ["failed", "Failed"],
    ["cancelled", "Cancelled"],
  ];
  it.each(cases)("renders %s as text %s with its class", (status, label) => {
    render(<StatusBadge status={status} />);
    const badge = screen.getByText(label);
    expect(badge).toHaveClass("au-badge", `au-badge--${status}`);
    expect(STATUS_LABELS[status]).toBe(label);
  });

  it("supports a custom label and the small size", () => {
    render(
      <StatusBadge status="running" size="sm">
        Indexing 62%
      </StatusBadge>,
    );
    expect(screen.getByText("Indexing 62%")).toHaveClass("au-badge--running", "au-badge--sm");
  });

  it("Badge variants", () => {
    render(
      <>
        <Badge>Draft</Badge>
        <Badge variant="solid">New</Badge>
      </>,
    );
    expect(screen.getByText("Draft")).toHaveClass("au-badge--neutral");
    expect(screen.getByText("New")).toHaveClass("au-badge--solid");
  });
});

describe("Tag, Chip, Kbd and Avatar", () => {
  it("Tag renders a labelled remove button that calls onRemove", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<Tag onRemove={onRemove}>pdf</Tag>);
    await user.click(screen.getByRole("button", { name: "Remove pdf" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("Chip toggles aria-pressed and reports it", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<Chip onPressedChange={onPressedChange}>Mine</Chip>);
    const chip = screen.getByRole("button", { name: "Mine" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    await user.keyboard("{Enter}");
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  it("Kbd and KbdSeq render keys", () => {
    const { container } = render(
      <>
        <Kbd>Esc</Kbd>
        <KbdSeq keys={["Ctrl", "K"]} />
      </>,
    );
    expect(container.querySelectorAll("kbd.au-kbd")).toHaveLength(3);
    expect(container.querySelector(".au-kbd-seq")).toHaveTextContent("CtrlK");
  });

  it("Avatar shows initials with an accessible name", () => {
    render(
      <AvatarGroup>
        <Avatar name="Ada Kowalski" />
        <Avatar name="Nia" size="lg" inverse />
      </AvatarGroup>,
    );
    expect(screen.getByRole("img", { name: "Ada Kowalski" })).toHaveTextContent("AK");
    expect(screen.getByRole("img", { name: "Nia" })).toHaveClass("au-avatar--lg", "au-avatar--inverse");
    expect(initialsOf("  maria  del  carmen ")).toBe("MC");
    expect(initialsOf("")).toBe("?");
  });
});

describe("Tabs", () => {
  const items = [
    { value: "overview", label: "Overview", content: <p>Overview panel</p> },
    { value: "runs", label: "Runs", count: 128, content: <p>Runs panel</p> },
    { value: "approvals", label: "Approvals", count: 3, content: <p>Approvals panel</p> },
    { value: "settings", label: "Settings", disabled: true, content: <p>Settings panel</p> },
  ];

  it("renders roles, selection and a roving tabindex", () => {
    render(<Tabs items={items} aria-label="Agent sections" />);
    expect(screen.getByRole("tablist", { name: "Agent sections" })).toBeInTheDocument();
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs.map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1"]);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveTextContent("Overview panel");
    expect(panel).toHaveAttribute("aria-labelledby", tabs[0]?.id);
    expect(tabs[0]).toHaveAttribute("aria-controls", panel.id);
  });

  it("clicking switches the visible panel", async () => {
    const user = userEvent.setup();
    render(<Tabs items={items} aria-label="Sections" />);
    await user.click(screen.getByRole("tab", { name: /Runs/ }));
    expect(screen.getByRole("tab", { name: /Runs/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Runs panel");
    expect(screen.getByText("Overview panel")).not.toBeVisible();
  });

  it("arrow keys wrap and skip disabled tabs; Home and End jump", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Tabs items={items} aria-label="Sections" onValueChange={onValueChange} />);
    screen.getByRole("tab", { name: "Overview" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Runs/ })).toHaveFocus();
    expect(screen.getByRole("tab", { name: /Runs/ })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Approvals/ })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: /Approvals/ })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: /Approvals/ })).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith("approvals");
  });

  it("counts are announced in parentheses for screen readers", () => {
    render(<Tabs items={items} aria-label="Sections" />);
    expect(screen.getByRole("tab", { name: /^Runs\s*\(\s*128\s*\)$/ })).toBeInTheDocument();
  });

  it("compound usage selects the first tab when no value is given", () => {
    render(
      <Tabs>
        <TabList aria-label="Compound">
          <Tab value="a">Alpha</Tab>
          <Tab value="b">Beta</Tab>
        </TabList>
        <TabPanel value="a">Alpha content</TabPanel>
        <TabPanel value="b">Beta content</TabPanel>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Alpha content");
  });

  it("unmountInactive removes hidden panels", () => {
    render(<Tabs items={items} aria-label="Sections" unmountInactive />);
    expect(screen.queryByText("Runs panel")).not.toBeInTheDocument();
  });

  it("works controlled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Tabs items={items} aria-label="Sections" value="overview" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("tab", { name: /Runs/ }));
    expect(onValueChange).toHaveBeenCalledWith("runs");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    rerender(<Tabs items={items} aria-label="Sections" value="runs" onValueChange={onValueChange} />);
    expect(screen.getByRole("tab", { name: /Runs/ })).toHaveAttribute("aria-selected", "true");
  });
});
