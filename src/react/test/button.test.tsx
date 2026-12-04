import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, IconButton } from "../src";

describe("Button", () => {
  it("renders variant, size and type classes", () => {
    render(
      <Button variant="primary" size="lg" block>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveClass("au-btn", "au-btn--primary", "au-btn--lg", "au-btn--block");
    expect(button).toHaveAttribute("type", "button");
  });

  it("calls onClick and respects disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("loading sets aria-busy, keeps the label and ignores clicks", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button variant="primary" loading onClick={onClick}>
        Publishing
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Publishing" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveClass("is-loading");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("primary has an arrow by default and arrow={false} removes it; other variants can opt in", () => {
    const { rerender } = render(<Button variant="primary">A</Button>);
    expect(screen.getByRole("button")).not.toHaveClass("au-btn--no-arrow");
    rerender(
      <Button variant="primary" arrow={false}>
        A
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveClass("au-btn--no-arrow");
    rerender(
      <Button variant="secondary" arrow>
        A
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveClass("au-btn--arrow");
  });

  it("danger with confirm needs a second click and names what will be deleted", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button variant="danger" confirm confirmLabel="Delete Returns triage" onClick={onClick}>
        Delete agent
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Delete agent" });
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
    const confirming = screen.getByRole("button", { name: "Delete Returns triage" });
    expect(confirming).toHaveClass("is-confirming");
    await user.click(confirming);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Delete agent" })).not.toHaveClass("is-confirming");
  });

  it("the confirm step resets on Escape and on blur", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Button variant="danger" confirm confirmLabel="Really delete">
          Delete
        </Button>
        <button type="button">Elsewhere</button>
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("button", { name: "Really delete" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });
});

describe("IconButton", () => {
  it("has an accessible name, a square icon class and a glyph", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container } = render(<IconButton icon="plus" aria-label="Add agent" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Add agent" });
    expect(button).toHaveClass("au-btn--icon");
    expect(container.querySelector(".au-ic--plus")).toHaveAttribute("aria-hidden", "true");
    await user.click(button);
    expect(onClick).toHaveBeenCalled();
  });
});
