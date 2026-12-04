import { createContext, useContext, useEffect, useId, useRef } from "react";
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { cx, useControllableState } from "../utils";

interface TabsContextValue {
  baseId: string;
  value: string | undefined;
  setValue: (value: string) => void;
  unmountInactive: boolean;
}
const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tab, TabList and TabPanel must be used inside <Tabs>.");
  return ctx;
}

const tabId = (baseId: string, value: string) => `${baseId}-tab-${value}`;
const panelId = (baseId: string, value: string) => `${baseId}-panel-${value}`;

export interface TabItem {
  value: string;
  label: ReactNode;
  /** A count shown in superscript. */
  count?: number | string;
  disabled?: boolean;
  content?: ReactNode;
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Convenience: renders the list and the panels from data. */
  items?: TabItem[];
  /** Accessible name of the tab list when using `items`. */
  "aria-label"?: string;
  /** Unmount panels that are not selected (default: keep them mounted but hidden). */
  unmountInactive?: boolean;
}

/**
 * Tabs with automatic activation. Arrow keys move between tabs, Home and End jump to the ends.
 * Use `items` for the short form, or compose TabList, Tab and TabPanel.
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  items,
  unmountInactive = false,
  className,
  children,
  "aria-label": ariaLabel,
  ...rest
}: TabsProps) {
  const baseId = useId();
  const firstItem = items?.find((item) => !item.disabled)?.value;
  const [current, setCurrent] = useControllableState<string | undefined>(value, defaultValue ?? firstItem, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  return (
    <TabsContext.Provider value={{ baseId, value: current, setValue: setCurrent, unmountInactive }}>
      <div {...rest} className={className}>
        {items ? (
          <>
            <TabList aria-label={ariaLabel}>
              {items.map((item) => (
                <Tab key={item.value} value={item.value} count={item.count} disabled={item.disabled}>
                  {item.label}
                </Tab>
              ))}
            </TabList>
            {items.map((item) => (
              <TabPanel key={item.value} value={item.value}>
                {item.content}
              </TabPanel>
            ))}
          </>
        ) : (
          children
        )}
      </div>
    </TabsContext.Provider>
  );
}

export interface TabListProps extends HTMLAttributes<HTMLDivElement> {
  boxed?: boolean;
}

export function TabList({ boxed, className, onKeyDown, children, ...rest }: TabListProps) {
  const ctx = useTabsContext();
  const ref = useRef<HTMLDivElement>(null);

  // With no value (compound use without defaultValue) select the first enabled tab.
  useEffect(() => {
    if (ctx.value !== undefined) return;
    const first = ref.current?.querySelector<HTMLElement>('[role="tab"]:not(:disabled)');
    const firstValue = first?.dataset.value;
    if (firstValue) ctx.setValue(firstValue);
  }, [ctx]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const tabs = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)') ?? []);
    if (tabs.length === 0) return;
    const index = tabs.findIndex((tab) => tab === document.activeElement);
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const target = tabs[next];
    target?.focus();
    const targetValue = target?.dataset.value;
    if (targetValue) ctx.setValue(targetValue);
  }

  return (
    // The list only forwards arrow keys to its roving-tabindex tabs, so it is not focusable itself.
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus
    <div
      {...rest}
      ref={ref}
      role="tablist"
      className={cx("au-tabs", boxed && "au-tabs--boxed", className)}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
}

export interface TabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  value: string;
  count?: number | string;
}

export function Tab({ value, count, className, onClick, children, type = "button", ...rest }: TabProps) {
  const ctx = useTabsContext();
  const selected = ctx.value === value;
  return (
    <button
      {...rest}
      type={type}
      role="tab"
      id={tabId(ctx.baseId, value)}
      data-value={value}
      aria-selected={selected}
      aria-controls={panelId(ctx.baseId, value)}
      tabIndex={selected ? 0 : -1}
      className={cx("au-tab", className)}
      onClick={(event) => {
        ctx.setValue(value);
        onClick?.(event);
      }}
    >
      {children}
      {count !== undefined ? (
        <span className="au-tab__count">
          <span className="au-sr-only"> (</span>
          {count}
          <span className="au-sr-only">)</span>
        </span>
      ) : null}
    </button>
  );
}

export interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
}

export function TabPanel({ value, className, children, ...rest }: TabPanelProps) {
  const ctx = useTabsContext();
  const selected = ctx.value === value;
  if (!selected && ctx.unmountInactive) return null;
  return (
    <div
      {...rest}
      role="tabpanel"
      id={panelId(ctx.baseId, value)}
      aria-labelledby={tabId(ctx.baseId, value)}
      hidden={!selected}
      tabIndex={0}
      className={cx("au-tabpanel", className)}
    >
      {children}
    </div>
  );
}
