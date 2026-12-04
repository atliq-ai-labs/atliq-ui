import { useRef, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, ConfirmDialog, Dialog, Drawer, Input, Menu } from "../src";

function DialogHarness({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      <Dialog
        open={open}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        title="Rename agent"
        eyebrow="Agent"
        description="Pick a new name."
        footer={
          <>
            <Button variant="ghost">Cancel</Button>
            <Button variant="primary">Save</Button>
          </>
        }
      >
        <Input aria-label="Name" />
      </Dialog>
    </>
  );
}

describe("Dialog", () => {
  it("renders nothing while closed", () => {
    render(<Dialog open={false} onClose={() => undefined} title="Hidden" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is a labelled, described, modal dialog rendered in the body", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);
    await user.click(screen.getByRole("button", { name: "Open dialog" }));
    const dialog = screen.getByRole("dialog", { name: "Rename agent" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Pick a new name.");
    expect(dialog.parentElement).toHaveClass("au-modal");
    expect(dialog.closest("body")).toBe(document.body);
    expect(document.documentElement.style.overflow).toBe("hidden");
  });

  it("focuses the first field and traps Tab and Shift+Tab", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);
    await user.click(screen.getByRole("button", { name: "Open dialog" }));
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
  });

  it("Escape closes it, restores focus to the trigger and unlocks scrolling", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<DialogHarness onClose={onClose} />);
    const trigger = screen.getByRole("button", { name: "Open dialog" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("pressing the scrim closes it; pressing inside does not; closeOnScrim can be disabled", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(
      <Dialog open onClose={onClose} title="Scrim">
        <p>Inside</p>
      </Dialog>,
    );
    await user.click(screen.getByText("Inside"));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("dialog").parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(
      <Dialog open onClose={onClose} title="Scrim" closeOnScrim={false}>
        <p>Inside</p>
      </Dialog>,
    );
    await user.click(screen.getByRole("dialog").parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("the close button closes it", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="Close me" />);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("initialFocusRef overrides the first-field rule", () => {
    function Focused() {
      const ref = useRef<HTMLButtonElement>(null);
      return (
        <Dialog open onClose={() => undefined} title="Pick" initialFocusRef={ref}>
          <Input aria-label="Field" />
          <button type="button" ref={ref}>
            Pick me
          </button>
        </Dialog>
      );
    }
    render(<Focused />);
    expect(screen.getByRole("button", { name: "Pick me" })).toHaveFocus();
  });

  it("with only buttons, the footer's first button is focused", () => {
    render(
      <Dialog open onClose={() => undefined} title="Done?" footer={<Button>Not yet</Button>}>
        <p>Text</p>
      </Dialog>,
    );
    expect(screen.getByRole("button", { name: "Not yet" })).toHaveFocus();
  });

  it("only the topmost of two open dialogs reacts to Escape", async () => {
    const user = userEvent.setup();
    const first = vi.fn();
    const second = vi.fn();
    render(
      <>
        <Dialog open onClose={first} title="First" />
        <Dialog open onClose={second} title="Second" />
      </>,
    );
    await user.keyboard("{Escape}");
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it("Escape inside an open menu closes the menu, not the dialog", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="With menu">
        <Menu label="More" items={[{ label: "One" }, { label: "Two" }]} trigger={<Button>More</Button>} />
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("ConfirmDialog", () => {
  it("is an alertdialog that starts on Cancel and confirms with one click", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete Returns triage?"
        description="This removes the agent and its run history."
        confirmLabel="Delete agent"
      />,
    );
    const dialog = screen.getByRole("alertdialog", { name: "Delete Returns triage?" });
    expect(dialog).toHaveAccessibleDescription("This removes the agent and its run history.");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Delete agent" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("with confirmName the action stays disabled until the name is typed", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<ConfirmDialog open onClose={() => undefined} onConfirm={onConfirm} title="Delete?" confirmLabel="Delete agent" confirmName="Returns triage" />);
    const field = screen.getByRole("textbox", { name: "Type Returns triage to confirm" });
    expect(field).toHaveFocus();
    const confirm = screen.getByRole("button", { name: "Delete agent" });
    expect(confirm).toBeDisabled();
    await user.type(field, "Returns");
    expect(confirm).toBeDisabled();
    await user.type(field, " triage");
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("Cancel and Escape close without confirming", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog open onClose={onClose} onConfirm={onConfirm} title="Delete?" />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("Drawer", () => {
  function DrawerHarness({ side }: { side?: "end" | "start" }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open drawer
        </button>
        <Drawer open={open} onClose={() => setOpen(false)} title="run_4821" eyebrow="Run" side={side} footer={<Button>Open full run</Button>}>
          <p>Details</p>
        </Drawer>
      </>
    );
  }

  it("slides in with dialog semantics, a side class and a trapped focus", async () => {
    const user = userEvent.setup();
    const { container } = render(<DrawerHarness side="start" />);
    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    const drawer = screen.getByRole("dialog", { name: "run_4821" });
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(document.querySelector(".au-drawer")).toHaveClass("au-drawer--start");
    expect(container.querySelector(".au-drawer")).toBeNull();
    expect(screen.getByRole("button", { name: "Open full run" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Open full run" })).toHaveFocus();
  });

  it("Escape and the scrim close it and focus returns to the trigger", async () => {
    const user = userEvent.setup();
    render(<DrawerHarness />);
    const trigger = screen.getByRole("button", { name: "Open drawer" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(document.querySelector(".au-drawer") as HTMLElement);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
