import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CommandPalette, fuzzyFilter, fuzzyScore, matchesCombo, parseCombo, useHotkeys } from "../src";
import type { CommandItem } from "../src";

function key(init: KeyboardEventInit & { key: string }): KeyboardEvent {
  return new KeyboardEvent("keydown", init);
}

describe("parseCombo and matchesCombo", () => {
  it("mod+k matches Ctrl and Cmd, but not a bare k or shifted letters", () => {
    const combo = parseCombo("mod+k");
    expect(matchesCombo(combo, key({ key: "k", ctrlKey: true }))).toBe(true);
    expect(matchesCombo(combo, key({ key: "k", metaKey: true }))).toBe(true);
    expect(matchesCombo(combo, key({ key: "K", ctrlKey: true }))).toBe(true);
    expect(matchesCombo(combo, key({ key: "k" }))).toBe(false);
    expect(matchesCombo(combo, key({ key: "k", ctrlKey: true, altKey: true }))).toBe(false);
  });
  it("matches / and ? and shift+/", () => {
    expect(matchesCombo(parseCombo("/"), key({ key: "/" }))).toBe(true);
    expect(matchesCombo(parseCombo("/"), key({ key: "?", shiftKey: true }))).toBe(false);
    expect(matchesCombo(parseCombo("?"), key({ key: "?", shiftKey: true }))).toBe(true);
    expect(matchesCombo(parseCombo("shift+/"), key({ key: "?", shiftKey: true }))).toBe(true);
    expect(matchesCombo(parseCombo("shift+/"), key({ key: "/" }))).toBe(false);
  });
  it("handles explicit modifiers and named keys", () => {
    expect(matchesCombo(parseCombo("ctrl+shift+p"), key({ key: "P", ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(matchesCombo(parseCombo("ctrl+p"), key({ key: "p", ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(matchesCombo(parseCombo("esc"), key({ key: "Escape" }))).toBe(true);
    expect(matchesCombo(parseCombo("t"), key({ key: "t", ctrlKey: true }))).toBe(false);
  });
});

describe("useHotkeys", () => {
  function Harness({ allowInInputs = false, enabled = true }: { allowInInputs?: boolean; enabled?: boolean }) {
    const [log, setLog] = useState<string[]>([]);
    useHotkeys(
      {
        "mod+k": () => setLog((l) => [...l, "palette"]),
        "/": () => setLog((l) => [...l, "search"]),
        "?": () => setLog((l) => [...l, "help"]),
      },
      { allowInInputs, enabled },
    );
    return (
      <div>
        <input aria-label="field" />
        <output aria-label="log">{log.join(",")}</output>
      </div>
    );
  }

  it("fires shortcuts on the document", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.keyboard("{Control>}k{/Control}");
    await user.keyboard("/");
    await user.keyboard("?");
    expect(screen.getByLabelText("log")).toHaveTextContent("palette,search,help");
  });

  it("ignores plain shortcuts while typing but keeps mod shortcuts", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByLabelText("field"));
    await user.keyboard("/?");
    expect(screen.getByLabelText("log")).toHaveTextContent("");
    expect(screen.getByLabelText("field")).toHaveValue("/?");
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByLabelText("log")).toHaveTextContent("palette");
  });

  it("allowInInputs lets plain shortcuts through; enabled=false turns everything off", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness allowInInputs />);
    await user.click(screen.getByLabelText("field"));
    await user.keyboard("/");
    expect(screen.getByLabelText("log")).toHaveTextContent("search");
    rerender(<Harness enabled={false} />);
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByLabelText("log")).toHaveTextContent("search");
    expect(screen.getByLabelText("log")).not.toHaveTextContent("palette");
  });

  it("prevents the default action of a matched shortcut", () => {
    render(<Harness />);
    const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true, cancelable: true });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe("fuzzy matching", () => {
  it("scores substrings above subsequences and rejects non-matches", () => {
    expect(fuzzyScore("", "anything")).toBe(0);
    expect(fuzzyScore("ret", "Returns triage")).toBeGreaterThan(fuzzyScore("rtg", "Returns triage"));
    expect(fuzzyScore("rtg", "Returns triage")).toBeGreaterThan(0);
    expect(fuzzyScore("zzz", "Returns triage")).toBe(-1);
    expect(fuzzyScore("ret", "returns")).toBeGreaterThan(fuzzyScore("ret", "secret returns"));
  });

  it("fuzzyFilter keeps group order and ranks within a group", () => {
    const items: CommandItem[] = [
      { id: "1", title: "Settings", group: "Pages", onSelect: vi.fn() },
      { id: "2", title: "Retry last failed run", group: "Actions", onSelect: vi.fn() },
      { id: "3", title: "Returns triage", group: "Pages", onSelect: vi.fn() },
      { id: "4", title: "Secret store", group: "Pages", keywords: ["ret"], onSelect: vi.fn() },
    ];
    expect(fuzzyFilter(items, "").map((i) => i.id)).toEqual(["1", "2", "3", "4"]);
    // Groups appear in order of their first match (Actions matched first); within Pages the title match beats the keyword match.
    const result = fuzzyFilter(items, "ret").map((i) => i.id);
    expect(result).toEqual(["2", "3", "4"]);
  });
});

describe("CommandPalette", () => {
  function Harness({ onSelect }: { onSelect: () => void }) {
    const [open, setOpen] = useState(false);
    const items: CommandItem[] = [
      { id: "agents", title: "Agents", group: "Pages", hint: "Browse agents", onSelect: () => onSelect() },
      { id: "runs", title: "Runs", group: "Pages", onSelect: () => onSelect() },
      { id: "retry", title: "Retry last failed run", group: "Actions", shortcut: ["R"], onSelect: () => onSelect() },
    ];
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open palette
        </button>
        <CommandPalette open={open} onOpenChange={setOpen} items={items} />
      </>
    );
  }

  it("opens with Ctrl+K as a modal combobox over a listbox", async () => {
    const user = userEvent.setup();
    render(<Harness onSelect={() => undefined} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.keyboard("{Control>}k{/Control}");
    const dialog = screen.getByRole("dialog", { name: "Command palette" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    const input = screen.getByRole("combobox");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", screen.getAllByRole("option")[0]?.id);
    expect(screen.getByText("Pages")).toHaveClass("au-cmdk__group");
    expect(screen.getByText("Actions")).toBeInTheDocument();
  });

  it("filters as you type and shows an empty message", async () => {
    const user = userEvent.setup();
    render(<Harness onSelect={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Open palette" }));
    await user.type(screen.getByRole("combobox"), "retry");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: /Retry last failed run/ })).toBeInTheDocument();
    await user.clear(screen.getByRole("combobox"));
    await user.type(screen.getByRole("combobox"), "qqqq");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No matches.")).toBeInTheDocument();
  });

  it("arrow keys move the active option and Enter runs it, closing the palette", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const trigger = screen.getByRole("button", { name: "Open palette" });
    await user.click(trigger);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getAllByRole("option")[2]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowUp}");
    expect(screen.getAllByRole("option")[2]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("clicking an option runs it", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    await user.click(screen.getByRole("button", { name: "Open palette" }));
    await user.click(screen.getByRole("option", { name: /Runs/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Escape closes it and returns focus; Tab stays inside", async () => {
    const user = userEvent.setup();
    render(<Harness onSelect={() => undefined} />);
    const trigger = screen.getByRole("button", { name: "Open palette" });
    await user.click(trigger);
    await user.tab();
    expect(screen.getByRole("combobox")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("pressing the scrim closes it", async () => {
    const user = userEvent.setup();
    render(<Harness onSelect={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Open palette" }));
    await user.click(screen.getByRole("dialog").parentElement as HTMLElement);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Ctrl+K toggles it closed again, and hotkey={false} disables the shortcut", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<CommandPalette open items={[]} onOpenChange={onOpenChange} />);
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    rerender(<CommandPalette open={false} items={[]} onOpenChange={onOpenChange} hotkey={false} />);
    onOpenChange.mockClear();
    await user.keyboard("{Control>}k{/Control}");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
