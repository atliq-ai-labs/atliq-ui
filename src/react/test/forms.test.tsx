import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox, FormField, Input, Radio, RadioGroup, SearchField, Segmented, Select, Switch, Textarea } from "../src";

describe("FormField and inputs", () => {
  it("wires label, help and an error block to the control", () => {
    render(
      <FormField label="Webhook URL" help="Use https." error="Must be an https:// address" required>
        <Input defaultValue="ftp://x" />
      </FormField>,
    );
    const input = screen.getByLabelText(/Webhook URL/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-required", "true");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Must be an https:// address");
    expect(alert).toHaveClass("au-field__error");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(describedBy.split(" ")).toContain(alert.id);
    expect(describedBy.split(" ")).toContain(screen.getByText("Use https.").id);
    expect(screen.getByText("Required")).toHaveClass("au-field__req");
  });

  it("has no error wiring when valid", () => {
    render(
      <FormField label="Name">
        <Input />
      </FormField>,
    );
    const input = screen.getByLabelText("Name");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("supports a render function for native controls", () => {
    render(
      <FormField label="Notes" error="Too short">
        {(props) => <textarea {...props} />}
      </FormField>,
    );
    const area = screen.getByLabelText("Notes");
    expect(area).toHaveAttribute("aria-invalid", "true");
    expect(area.id).toBeTruthy();
  });

  it("applies classes to Input, Textarea and Select, and typing works", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Input aria-label="id" mono size="sm" />
        <Textarea aria-label="body" code />
        <Select aria-label="model" size="sm" defaultValue="b">
          <option value="a">A</option>
          <option value="b">B</option>
        </Select>
      </>,
    );
    const input = screen.getByLabelText("id");
    expect(input).toHaveClass("au-input", "au-input--mono", "au-input--sm");
    expect(screen.getByLabelText("body")).toHaveClass("au-textarea", "au-textarea--code");
    const select = screen.getByLabelText("model");
    expect(select).toHaveClass("au-select", "au-select--sm");
    await user.type(input, "agent_1");
    expect(input).toHaveValue("agent_1");
    await user.selectOptions(select, "a");
    expect(select).toHaveValue("a");
  });

  it("an explicit aria-invalid on Input sets the invalid state without a FormField", () => {
    render(<Input aria-label="x" invalid />);
    expect(screen.getByLabelText("x")).toHaveAttribute("aria-invalid", "true");
  });
});

describe("Checkbox, Radio and Switch", () => {
  it("Checkbox toggles with the keyboard and shows the label", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox label="Run failed" onChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Run failed" });
    expect(box).toHaveClass("au-check__input");
    await user.tab();
    expect(box).toHaveFocus();
    await user.keyboard(" ");
    expect(box).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(1);
    await user.keyboard(" ");
    expect(box).not.toBeChecked();
  });

  it("Checkbox sets the indeterminate property and renders bare with an aria-label", () => {
    const { rerender } = render(<Checkbox aria-label="Select all" indeterminate />);
    const box = screen.getByRole("checkbox", { name: "Select all" }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box.closest("label")).toBeNull();
    rerender(<Checkbox aria-label="Select all" indeterminate={false} />);
    expect((screen.getByRole("checkbox") as HTMLInputElement).indeterminate).toBe(false);
  });

  it("RadioGroup selects with arrow keys and reports the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RadioGroup legend="Retrieval" defaultValue="hybrid" onValueChange={onValueChange}>
        <Radio value="hybrid" label="Hybrid" />
        <Radio value="vector" label="Vector only" />
        <Radio value="keyword" label="Keyword only" />
      </RadioGroup>,
    );
    expect(screen.getByRole("radiogroup", { name: "Retrieval" })).toBeInTheDocument();
    const hybrid = screen.getByRole("radio", { name: "Hybrid" });
    expect(hybrid).toBeChecked();
    hybrid.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Vector only" })).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith("vector");
    await user.click(screen.getByRole("radio", { name: "Keyword only" }));
    expect(onValueChange).toHaveBeenLastCalledWith("keyword");
    expect(hybrid).not.toBeChecked();
  });

  it("Switch has role switch and toggles with Space", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch label="Require approval" onChange={onChange} showState />);
    const toggle = screen.getByRole("switch", { name: /Require approval/ });
    expect(toggle).not.toBeChecked();
    expect(screen.getByText("OFF")).toBeInTheDocument();
    await user.tab();
    await user.keyboard(" ");
    expect(toggle).toBeChecked();
    expect(screen.getByText("ON")).toBeInTheDocument();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("Segmented", () => {
  const options = [
    { value: "all", label: "All" },
    { value: "running", label: "Running" },
    { value: "failed", label: "Failed", disabled: true },
    { value: "done", label: "Done" },
  ];

  it("is a radiogroup with a roving tabindex", () => {
    render(<Segmented aria-label="Status" options={options} defaultValue="running" />);
    expect(screen.getByRole("radiogroup", { name: "Status" })).toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("tabindex"))).toEqual(["-1", "0", "-1", "-1"]);
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false", "false"]);
  });

  it("arrow keys move and select, skipping disabled items; Home and End jump", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Segmented aria-label="Status" options={options} defaultValue="all" onValueChange={onValueChange} />);
    screen.getByRole("radio", { name: "All" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Running" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Running" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Done" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "All" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("radio", { name: "Done" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("radio", { name: "All" })).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith("all");
  });

  it("works as a controlled component", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState("all");
      return (
        <>
          <Segmented aria-label="Status" options={options} value={value} onValueChange={setValue} />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole("radio", { name: "Done" }));
    expect(screen.getByText("done")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Done" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("SearchField", () => {
  it("shows the / hint while empty and a clear button once it has text", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<SearchField label="Search runs" onValueChange={onValueChange} />);
    expect(container.querySelector(".au-search__hint")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
    const input = screen.getByRole("searchbox", { name: "Search runs" });
    await user.type(input, "run");
    expect(onValueChange).toHaveBeenLastCalledWith("run");
    expect(container.querySelector(".au-search__hint")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith("");
  });

  it("Escape clears a non-empty field", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<SearchField label="Search" defaultValue="abc" onClear={onClear} />);
    const input = screen.getByRole("searchbox");
    input.focus();
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("the global / hotkey focuses the field outside text fields only", async () => {
    const user = userEvent.setup();
    render(
      <>
        <SearchField label="Search" hotkey />
        <textarea aria-label="notes" />
      </>,
    );
    const search = screen.getByRole("searchbox");
    await user.click(screen.getByLabelText("notes"));
    await user.keyboard("/");
    expect(search).not.toHaveFocus();
    expect(screen.getByLabelText("notes")).toHaveValue("/");
    (document.activeElement as HTMLElement).blur();
    await user.keyboard("/");
    expect(search).toHaveFocus();
    expect(search).toHaveValue("");
  });
});
