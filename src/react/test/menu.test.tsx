import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, Menu } from "../src";
import type { MenuEntry } from "../src";

function setup(overrides: Partial<{ items: MenuEntry[]; onOpenChange: (open: boolean) => void }> = {}) {
  const onDuplicate = vi.fn();
  const onDelete = vi.fn();
  const onPin = vi.fn();
  const items: MenuEntry[] = overrides.items ?? [
    { type: "heading", label: "Run" },
    { label: "Duplicate", shortcut: "D", onSelect: onDuplicate },
    { label: "Export", disabled: true, onSelect: vi.fn() },
    { label: "Rename", onSelect: vi.fn() },
    { label: "Pin to top", checked: true, onSelect: onPin },
    { type: "separator" },
    { label: "Delete run", danger: true, onSelect: onDelete },
  ];
  render(
    <div>
      <Menu label="Run actions" items={items} onOpenChange={overrides.onOpenChange} trigger={<Button>Actions</Button>} />
      <button type="button">Outside</button>
    </div>,
  );
  return { onDuplicate, onDelete, onPin };
}

describe("Menu", () => {
  it("opens from the trigger with menu semantics and focuses the first enabled item", async () => {
    const user = userEvent.setup();
    setup();
    const trigger = screen.getByRole("button", { name: "Actions" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await user.click(trigger);
    expect(screen.getByRole("menu", { name: "Run actions" })).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: /Duplicate/ })).toHaveFocus();
    expect(screen.getByRole("menuitemcheckbox", { name: "Pin to top" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitem", { name: "Delete run" })).toHaveClass("au-menu__item--danger");
    expect(screen.getByText("D")).toHaveClass("au-menu__shortcut");
  });

  it("arrow keys wrap and skip disabled items; Home and End jump", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Rename" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitemcheckbox", { name: "Pin to top" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Delete run" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: /Duplicate/ })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete run" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: /Duplicate/ })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Delete run" })).toHaveFocus();
  });

  it("typing a letter jumps to a matching item", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.keyboard("r");
    expect(screen.getByRole("menuitem", { name: "Rename" })).toHaveFocus();
    await user.keyboard("{Escape}");
  });

  it("Escape closes the menu and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    setup({ onOpenChange });
    const trigger = screen.getByRole("button", { name: "Actions" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("an outside click closes the menu", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("choosing an item runs it, closes the menu and restores focus", async () => {
    const user = userEvent.setup();
    const { onDuplicate } = setup();
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.keyboard("{Enter}");
    expect(onDuplicate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions" })).toHaveFocus();
  });

  it("a disabled item cannot be chosen", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    setup({ items: [{ label: "Export", disabled: true, onSelect }, { label: "Open" }] });
    await user.click(screen.getByRole("button", { name: "Actions" }));
    const disabled = screen.getByRole("menuitem", { name: "Export" });
    expect(disabled).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("menuitem", { name: "Open" })).toHaveFocus();
    await user.click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("a checkbox item toggles without closing the menu", async () => {
    const user = userEvent.setup();
    const { onPin } = setup();
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Pin to top" }));
    expect(onPin).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("ArrowDown on the trigger opens the menu; Tab closes it", async () => {
    const user = userEvent.setup();
    setup();
    screen.getByRole("button", { name: "Actions" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
