import { render, renderHook, act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable, TBody, TD, TH, THead, TR, Table, nextSortDirection, sortRows, useSort } from "../src";
import type { DataTableColumn } from "../src";

interface Run {
  id: string;
  agent: string;
  duration: number | null;
  tokens: number;
}
const rows: Run[] = [
  { id: "run_10", agent: "Returns triage", duration: 6.1, tokens: 3240 },
  { id: "run_9", agent: "Order status agent", duration: 1.8, tokens: 1206 },
  { id: "run_8", agent: "Warranty lookup", duration: null, tokens: 388 },
  { id: "run_2", agent: "Order status agent", duration: 9.4, tokens: 4812 },
];

describe("sorting helpers", () => {
  it("nextSortDirection cycles none, ascending, descending, none", () => {
    expect(nextSortDirection("none")).toBe("ascending");
    expect(nextSortDirection(undefined)).toBe("ascending");
    expect(nextSortDirection("ascending")).toBe("descending");
    expect(nextSortDirection("descending")).toBe("none");
  });

  it("sortRows sorts numbers, uses natural order for strings and never mutates", () => {
    const copy = [...rows];
    expect(sortRows(rows, "tokens", "ascending").map((r) => r.tokens)).toEqual([388, 1206, 3240, 4812]);
    expect(sortRows(rows, "tokens", "descending").map((r) => r.tokens)).toEqual([4812, 3240, 1206, 388]);
    expect(sortRows(rows, "id", "ascending").map((r) => r.id)).toEqual(["run_2", "run_8", "run_9", "run_10"]);
    expect(rows).toEqual(copy);
  });

  it("empty values always sort last, in both directions", () => {
    expect(sortRows(rows, "duration", "ascending").map((r) => r.duration)).toEqual([1.8, 6.1, 9.4, null]);
    expect(sortRows(rows, "duration", "descending").map((r) => r.duration)).toEqual([9.4, 6.1, 1.8, null]);
  });

  it("is stable, accepts an accessor and a custom comparator, and none keeps the original order", () => {
    const sorted = sortRows(rows, "agent", "ascending");
    expect(sorted.filter((r) => r.agent === "Order status agent").map((r) => r.id)).toEqual(["run_9", "run_2"]);
    expect(sortRows(rows, (r) => r.agent.length, "ascending")[0]?.agent).toBe("Returns triage");
    expect(sortRows(rows, "tokens", "ascending", (a, b) => Number(b) - Number(a)).map((r) => r.tokens)[0]).toBe(4812);
    expect(sortRows(rows, "tokens", "none")).toEqual(rows);
  });

  it("useSort toggles the state and exposes aria-sort", () => {
    const { result } = renderHook(() => useSort(rows));
    expect(result.current.sort).toBeNull();
    expect(result.current.ariaSort("tokens")).toBe("none");
    act(() => result.current.toggle("tokens"));
    expect(result.current.ariaSort("tokens")).toBe("ascending");
    expect(result.current.sorted[0]?.tokens).toBe(388);
    act(() => result.current.toggle("tokens"));
    expect(result.current.ariaSort("tokens")).toBe("descending");
    expect(result.current.sorted[0]?.tokens).toBe(4812);
    act(() => result.current.toggle("tokens"));
    expect(result.current.sort).toBeNull();
    expect(result.current.sorted).toEqual(rows);
    act(() => result.current.toggle("agent"));
    act(() => result.current.toggle("tokens"));
    expect(result.current.ariaSort("agent")).toBe("none");
    expect(result.current.ariaSort("tokens")).toBe("ascending");
  });
});

const columns: DataTableColumn<Run>[] = [
  { key: "id", header: "Run", mono: true, sortable: true },
  { key: "agent", header: "Agent", sortable: true },
  { key: "duration", header: "Duration", numeric: true, sortable: true, cell: (r) => (r.duration === null ? "n/a" : `${r.duration} s`) },
  { key: "tokens", header: "Tokens", numeric: true },
];

function firstColumn(): string[] {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent ?? "");
}

describe("DataTable", () => {
  it("renders headers, aria-sort on sortable columns only, and cells", () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} caption="Runs" />);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Runs")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Run" })).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Tokens" })).not.toHaveAttribute("aria-sort");
    expect(screen.getByRole("columnheader", { name: "Duration" })).toHaveClass("au-num");
    expect(screen.getByText("9.4 s")).toHaveClass("au-num");
    expect(screen.getByText("n/a")).toBeInTheDocument();
    expect(firstColumn()).toEqual(["run_10", "run_9", "run_8", "run_2"]);
  });

  it("clicking a sortable header cycles ascending, descending and the original order", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} onSortChange={onSortChange} />);
    const header = () => screen.getByRole("columnheader", { name: "Run" });
    await user.click(within(header()).getByRole("button", { name: "Run" }));
    expect(header()).toHaveAttribute("aria-sort", "ascending");
    expect(firstColumn()).toEqual(["run_2", "run_8", "run_9", "run_10"]);
    await user.click(within(header()).getByRole("button", { name: "Run" }));
    expect(header()).toHaveAttribute("aria-sort", "descending");
    expect(firstColumn()).toEqual(["run_10", "run_9", "run_8", "run_2"]);
    await user.click(within(header()).getByRole("button", { name: "Run" }));
    expect(header()).toHaveAttribute("aria-sort", "none");
    expect(firstColumn()).toEqual(["run_10", "run_9", "run_8", "run_2"]);
    expect(onSortChange).toHaveBeenNthCalledWith(1, { key: "id", direction: "ascending" });
    expect(onSortChange).toHaveBeenNthCalledWith(3, null);
  });

  it("sorting another column resets the previous one", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} defaultSort={{ key: "id", direction: "ascending" }} />);
    expect(screen.getByRole("columnheader", { name: "Run" })).toHaveAttribute("aria-sort", "ascending");
    await user.click(screen.getByRole("button", { name: "Duration" }));
    expect(screen.getByRole("columnheader", { name: "Run" })).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Duration" })).toHaveAttribute("aria-sort", "ascending");
    expect(firstColumn()).toEqual(["run_9", "run_10", "run_2", "run_8"]);
  });

  it("manualSort leaves row order to the caller", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} manualSort />);
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(screen.getByRole("columnheader", { name: "Run" })).toHaveAttribute("aria-sort", "ascending");
    expect(firstColumn()).toEqual(["run_10", "run_9", "run_8", "run_2"]);
  });

  it("multiple selection uses checkboxes, aria-selected and select all with an indeterminate state", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        selectionMode="multiple"
        rowLabel={(r) => r.id}
        onSelectionChange={onSelectionChange}
      />,
    );
    const all = screen.getByRole("checkbox", { name: "Select all rows" }) as HTMLInputElement;
    await user.click(screen.getByRole("checkbox", { name: "Select run_9" }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["run_9"]);
    expect(all.indeterminate).toBe(true);
    const row = screen.getByRole("checkbox", { name: "Select run_9" }).closest("tr");
    expect(row).toHaveAttribute("aria-selected", "true");
    await user.click(all);
    expect(onSelectionChange).toHaveBeenLastCalledWith(["run_10", "run_9", "run_8", "run_2"]);
    expect(all.checked).toBe(true);
    await user.click(all);
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("single selection toggles a row on click and with Enter and Space", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} selectionMode="single" onRowClick={onRowClick} />);
    const [, first, second] = screen.getAllByRole("row");
    await user.click(within(first as HTMLElement).getByText("Returns triage"));
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
    await user.click(within(second as HTMLElement).getByText("Order status agent"));
    expect(first).toHaveAttribute("aria-selected", "false");
    expect(second).toHaveAttribute("aria-selected", "true");
    (second as HTMLElement).focus();
    await user.keyboard("{Enter}");
    expect(second).toHaveAttribute("aria-selected", "false");
    await user.keyboard(" ");
    expect(second).toHaveAttribute("aria-selected", "true");
  });

  it("clicking a control inside a row does not select the row", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const cols: DataTableColumn<Run>[] = [{ key: "id", header: "Run", cell: (r) => <button type="button">Open {r.id}</button> }];
    render(<DataTable columns={cols} rows={rows} rowKey={(r) => r.id} onRowClick={onRowClick} />);
    await user.click(screen.getByRole("button", { name: "Open run_9" }));
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("shows an empty message, row actions and a scrolling header", () => {
    const { rerender, container } = render(
      <DataTable columns={columns} rows={[]} rowKey={(r) => r.id} empty="No runs match." maxHeight={240} dense />,
    );
    expect(screen.getByText("No runs match.")).toHaveClass("au-table-empty");
    expect(container.querySelector(".au-table-wrap--scroll")).toHaveStyle("--au-table-max-h: 240px");
    expect(container.querySelector("table")).toHaveClass("au-table--dense");
    rerender(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} actions={(r) => <button type="button">Retry {r.id}</button>} />);
    expect(screen.getByRole("button", { name: "Retry run_9" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();
  });
});

describe("table primitives", () => {
  it("TH with onSort renders the sort button and aria-sort; TD flags", async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    render(
      <Table dense caption="Cap">
        <THead>
          <TR>
            <TH sort="descending" onSort={onSort}>
              Score
            </TH>
            <TH numeric>Plain</TH>
          </TR>
        </THead>
        <TBody>
          <TR selected>
            <TD mono wrap>
              abc
            </TD>
            <TD numeric>1</TD>
          </TR>
        </TBody>
      </Table>,
    );
    const th = screen.getByRole("columnheader", { name: "Score" });
    expect(th).toHaveAttribute("aria-sort", "descending");
    await user.click(within(th).getByRole("button"));
    expect(onSort).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("columnheader", { name: "Plain" })).not.toHaveAttribute("aria-sort");
    expect(screen.getByText("abc")).toHaveClass("au-mono", "au-wrap");
    expect(screen.getAllByRole("row")[1]).toHaveAttribute("aria-selected", "true");
  });
});
