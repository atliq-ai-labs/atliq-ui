import { isValidElement, useCallback, useMemo, useState } from "react";
import type {
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import { cx, useControllableState } from "../utils";
import { Checkbox } from "./Controls";

/* --------------------------------------------------------------- Sorting */

export type SortDirection = "ascending" | "descending";
export type AriaSort = SortDirection | "none";
export interface SortState {
  key: string;
  direction: SortDirection;
}
export type Comparator = (a: unknown, b: unknown) => number;

/** none, then ascending, then descending, then none again. */
export function nextSortDirection(current: AriaSort | undefined): AriaSort {
  if (current === "ascending") return "descending";
  if (current === "descending") return "none";
  return "ascending";
}

function isNil(value: unknown): value is null | undefined {
  return value === null || value === undefined || (typeof value === "number" && Number.isNaN(value));
}

/** Numbers numerically, dates by time, booleans false first, strings with natural (numeric) ordering. */
export function defaultCompare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

/**
 * Returns a sorted copy. Stable; empty values (null, undefined, NaN) always go last.
 * `key` is a property name or an accessor. `direction` "none" returns the rows in their original order.
 */
export function sortRows<T>(
  rows: readonly T[],
  key: string | ((row: T) => unknown),
  direction: AriaSort,
  compare: Comparator = defaultCompare,
): T[] {
  if (direction === "none") return [...rows];
  const read = typeof key === "function" ? key : (row: T) => (row as unknown as Record<string, unknown>)[key];
  const sign = direction === "ascending" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, value: read(row) }))
    .sort((x, y) => {
      const xNil = isNil(x.value);
      const yNil = isNil(y.value);
      if (xNil || yNil) return xNil && yNil ? x.index - y.index : xNil ? 1 : -1;
      const result = compare(x.value, y.value) * sign;
      return result !== 0 ? result : x.index - y.index;
    })
    .map((entry) => entry.row);
}

export interface UseSortOptions<T> {
  initial?: SortState | null;
  /** Per-column accessors (default: the property named by the key). */
  accessors?: Record<string, (row: T) => unknown>;
  /** Per-column comparators. */
  comparators?: Record<string, Comparator>;
}

export interface UseSortResult<T> {
  sort: SortState | null;
  setSort: (sort: SortState | null) => void;
  /** Cycles none, ascending, descending for a column. */
  toggle: (key: string) => void;
  sorted: T[];
  ariaSort: (key: string) => AriaSort;
}

/** Sort state plus the sorted rows. Pair with DataTable (`sort`, `onSortChange`, `manualSort`) or your own table. */
export function useSort<T>(rows: readonly T[], options: UseSortOptions<T> = {}): UseSortResult<T> {
  const [sort, setSort] = useState<SortState | null>(options.initial ?? null);
  const { accessors, comparators } = options;
  const sorted = useMemo(() => {
    if (!sort) return [...rows];
    return sortRows(rows, accessors?.[sort.key] ?? sort.key, sort.direction, comparators?.[sort.key]);
  }, [rows, sort, accessors, comparators]);
  const ariaSort = useCallback((key: string): AriaSort => (sort && sort.key === key ? sort.direction : "none"), [sort]);
  const toggle = useCallback((key: string) => {
    setSort((current) => {
      const next = nextSortDirection(current && current.key === key ? current.direction : "none");
      return next === "none" ? null : { key, direction: next };
    });
  }, []);
  return { sort, setSort, toggle, sorted, ariaSort };
}

/* ------------------------------------------------------------ Primitives */

export interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  dense?: boolean;
  roomy?: boolean;
  /** Without a border (inside a panel). */
  flat?: boolean;
  /** Scroll vertically past this height with a sticky header. */
  maxHeight?: number | string;
  caption?: ReactNode;
  /** Props for the scroll wrapper. */
  wrapProps?: HTMLAttributes<HTMLDivElement>;
}

/** The table inside a horizontally scrollable wrapper. Headers stay sticky when `maxHeight` is set. */
export function Table({ dense, roomy, flat, maxHeight, caption, wrapProps, className, children, ...rest }: TableProps) {
  const scroll = maxHeight !== undefined;
  const style = scroll
    ? ({ ...wrapProps?.style, "--au-table-max-h": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight } as CSSProperties)
    : wrapProps?.style;
  return (
    <div
      {...wrapProps}
      style={style}
      className={cx("au-table-wrap", flat && "au-table-wrap--flat", scroll && "au-table-wrap--scroll", wrapProps?.className)}
      // A scrolling region must be reachable by keyboard (WCAG 2.1.1).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={scroll ? 0 : wrapProps?.tabIndex}
    >
      <table {...rest} className={cx("au-table", dense && "au-table--dense", roomy && "au-table--roomy", className)}>
        {caption ? <caption>{caption}</caption> : null}
        {children}
      </table>
    </div>
  );
}

export function THead(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead {...props} />;
}
export function TBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}
export function TR({ selected, ...rest }: HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return <tr {...rest} aria-selected={selected ? true : rest["aria-selected"]} />;
}

export interface THProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "onClick"> {
  numeric?: boolean;
  narrow?: boolean;
  /** When set, the header is sortable: shows a button and exposes aria-sort. */
  sort?: AriaSort;
  onSort?: () => void;
}

export function TH({ numeric, narrow, sort, onSort, className, children, scope = "col", ...rest }: THProps) {
  const sortable = onSort !== undefined;
  return (
    <th
      {...rest}
      scope={scope}
      aria-sort={sortable ? (sort ?? "none") : undefined}
      className={cx(numeric && "au-num", narrow && "is-narrow", className)}
    >
      {sortable ? (
        <button type="button" className="au-table__sort" onClick={onSort}>
          {children}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export interface TDProps extends TdHTMLAttributes<HTMLTableCellElement> {
  numeric?: boolean;
  mono?: boolean;
  /** Allow long text to wrap (URLs, ids). */
  wrap?: boolean;
}
export function TD({ numeric, mono, wrap, className, ...rest }: TDProps) {
  return <td {...rest} className={cx(numeric && "au-num", mono && "au-mono", wrap && "au-wrap", className)} />;
}

/* ------------------------------------------------------------- DataTable */

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  /** Read the value used for sorting (and for the default cell). */
  accessor?: (row: T) => unknown;
  cell?: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  compare?: Comparator;
  numeric?: boolean;
  mono?: boolean;
  wrap?: boolean;
  narrow?: boolean;
}

export type SelectionMode = "none" | "single" | "multiple";

export interface DataTableProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  columns: DataTableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T, index: number) => string;
  /** Controlled sort. */
  sort?: SortState | null;
  defaultSort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  /** Rows are already sorted (server-side): only the header state changes. */
  manualSort?: boolean;
  selectionMode?: SelectionMode;
  selectedKeys?: string[];
  defaultSelectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  onRowClick?: (row: T) => void;
  /** Used in accessible names: "Select <label>". */
  rowLabel?: (row: T) => string;
  /** Hover actions at the end of each row. */
  actions?: (row: T) => ReactNode;
  dense?: boolean;
  flat?: boolean;
  maxHeight?: number | string;
  caption?: ReactNode;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  "aria-label"?: string;
}

/** A data-driven table: sortable headers (`aria-sort`), selectable rows (`aria-selected`), sticky header, dense mode. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  sort,
  defaultSort,
  onSortChange,
  manualSort,
  selectionMode = "none",
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  onRowClick,
  rowLabel,
  actions,
  dense,
  flat,
  maxHeight,
  caption,
  empty,
  className,
  "aria-label": ariaLabel,
  ...rest
}: DataTableProps<T>) {
  const [sortState, setSortState] = useControllableState<SortState | null>(sort, defaultSort ?? null, onSortChange);
  const [selection, setSelection] = useControllableState<string[]>(selectedKeys, defaultSelectedKeys ?? [], onSelectionChange);

  const ordered = useMemo(() => {
    if (manualSort || !sortState) return [...rows];
    const column = columns.find((c) => c.key === sortState.key);
    return sortRows(rows, column?.accessor ?? sortState.key, sortState.direction, column?.compare);
  }, [rows, columns, sortState, manualSort]);

  const keys = ordered.map((row, i) => rowKey(row, i));
  const selectedSet = new Set(selection);
  const allSelected = keys.length > 0 && keys.every((k) => selectedSet.has(k));
  const someSelected = keys.some((k) => selectedSet.has(k));
  const interactiveRows = selectionMode === "single" || Boolean(onRowClick);

  function toggleSort(key: string) {
    const current = sortState && sortState.key === key ? sortState.direction : "none";
    const next = nextSortDirection(current);
    setSortState(next === "none" ? null : { key, direction: next });
  }
  function toggleKey(key: string) {
    if (selectionMode === "single") setSelection(selectedSet.has(key) ? [] : [key]);
    else setSelection(selectedSet.has(key) ? selection.filter((k) => k !== key) : [...selection, key]);
  }
  function activateRow(row: T, key: string) {
    if (selectionMode === "single") toggleKey(key);
    onRowClick?.(row);
  }
  function onRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, row: T, key: string) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activateRow(row, key);
    }
  }

  const colCount = columns.length + (selectionMode === "multiple" ? 1 : 0) + (actions ? 1 : 0);
  const scroll = maxHeight !== undefined;
  const style = scroll
    ? ({ "--au-table-max-h": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight } as CSSProperties)
    : undefined;

  return (
    <div
      {...rest}
      style={{ ...style, ...rest.style }}
      // A scrolling region must be reachable by keyboard (WCAG 2.1.1).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={scroll ? 0 : undefined}
      className={cx("au-table-wrap", flat && "au-table-wrap--flat", scroll && "au-table-wrap--scroll", className)}
    >
      <table className={cx("au-table", dense && "au-table--dense")} aria-label={ariaLabel}>
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            {selectionMode === "multiple" ? (
              <th scope="col" className="is-narrow">
                <Checkbox
                  aria-label="Select all rows"
                  checked={allSelected}
                  indeterminate={!allSelected && someSelected}
                  onChange={() => setSelection(allSelected ? [] : keys)}
                />
              </th>
            ) : null}
            {columns.map((column) => {
              const active = sortState && sortState.key === column.key ? sortState.direction : "none";
              return (
                <TH
                  key={column.key}
                  numeric={column.numeric}
                  narrow={column.narrow}
                  sort={column.sortable ? active : undefined}
                  onSort={column.sortable ? () => toggleSort(column.key) : undefined}
                >
                  {column.header}
                </TH>
              );
            })}
            {actions ? (
              <th scope="col">
                <span className="au-sr-only">Actions</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {ordered.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="au-table-empty">
                {empty ?? "No rows."}
              </td>
            </tr>
          ) : (
            ordered.map((row, index) => {
              const key = keys[index] ?? String(index);
              const selected = selectedSet.has(key);
              const label = rowLabel ? rowLabel(row) : `row ${index + 1}`;
              return (
                // Rows that act as controls get tabIndex, Enter/Space and a click handler.
                <tr
                  key={key}
                  aria-selected={selectionMode !== "none" ? selected : undefined}
                  tabIndex={interactiveRows ? 0 : undefined}
                  className={onRowClick ? "is-clickable" : undefined}
                  onClick={
                    interactiveRows
                      ? (event) => {
                          if ((event.target as HTMLElement).closest("a, button, input, label, select, textarea")) return;
                          activateRow(row, key);
                        }
                      : undefined
                  }
                  onKeyDown={interactiveRows ? (event) => onRowKeyDown(event, row, key) : undefined}
                >
                  {selectionMode === "multiple" ? (
                    <td>
                      <Checkbox aria-label={`Select ${label}`} checked={selected} onChange={() => toggleKey(key)} />
                    </td>
                  ) : null}
                  {columns.map((column) => (
                    <TD key={column.key} numeric={column.numeric} mono={column.mono} wrap={column.wrap}>
                      {column.cell ? column.cell(row, index) : renderValue(column.accessor ? column.accessor(row) : readProp(row, column.key))}
                    </TD>
                  ))}
                  {actions ? (
                    <td>
                      <div className="au-table__actions">{actions(row)}</div>
                    </td>
                  ) : null}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

function readProp(row: unknown, key: string): unknown {
  return typeof row === "object" && row !== null ? (row as Record<string, unknown>)[key] : undefined;
}

function renderValue(value: unknown): ReactNode {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value instanceof Date) return value.toISOString();
  if (isValidElement(value)) return value;
  return String(value);
}
