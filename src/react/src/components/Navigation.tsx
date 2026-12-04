import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";
import { Button } from "./Button";
import { Icon } from "./Icon";

/* ------------------------------------------------------------ Breadcrumb */

export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
}

export interface BreadcrumbProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  items: BreadcrumbItem[];
  /** Render links through your router (for example a React Router Link); `children` is the label. */
  renderLink?: (props: { item: BreadcrumbItem; current: boolean; children: ReactNode }) => ReactNode;
}

/** `Agents / Order status agent / Run run_4821`. The last item is `aria-current="page"`. */
export function Breadcrumb({ items, renderLink, className, ...rest }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" {...rest} className={cx("au-breadcrumb", className)}>
      <ol>
        {items.map((item, index) => {
          const current = index === items.length - 1;
          let content: ReactNode;
          if (renderLink) {
            content = renderLink({ item, current, children: item.label });
          } else if (item.href !== undefined || item.onClick) {
            content = (
              <a
                href={item.href ?? "#"}
                aria-current={current ? "page" : undefined}
                onClick={(event) => {
                  if (item.onClick) {
                    event.preventDefault();
                    item.onClick();
                  }
                }}
              >
                {item.label}
              </a>
            );
          } else {
            content = <span aria-current={current ? "page" : undefined}>{item.label}</span>;
          }
          return <li key={index}>{content}</li>;
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------ Pagination */

function span(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/**
 * Page numbers with gaps, always the same width: [1, 2, 3, 4, 5, "gap", 20], [1, "gap", 9, 10, 11, "gap", 20],
 * [1, "gap", 16, 17, 18, 19, 20]. Small page counts list every page.
 */
export function getPageRange(page: number, pageCount: number, siblings = 1): Array<number | "gap"> {
  const total = Math.max(1, Math.floor(pageCount));
  const current = Math.min(Math.max(1, Math.floor(page)), total);
  const slots = siblings * 2 + 5;
  if (total <= slots) return span(1, total);
  const left = Math.max(current - siblings, 1);
  const right = Math.min(current + siblings, total);
  // A gap must hide at least two pages, otherwise show the page itself.
  const gapLeft = left > 3;
  const gapRight = right < total - 2;
  const edge = 3 + siblings * 2;
  if (!gapLeft && gapRight) return [...span(1, edge), "gap", total];
  if (gapLeft && !gapRight) return [1, "gap", ...span(total - edge + 1, total)];
  return [1, "gap", ...span(left, right), "gap", total];
}

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, "onChange"> {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Text at the left, e.g. "Showing 21 to 40 of 128". */
  info?: ReactNode;
  siblings?: number;
}

/** Previous and next buttons around numbered pages; the current page is `aria-current="page"`. */
export function Pagination({ page, pageCount, onPageChange, info, siblings = 1, className, ...rest }: PaginationProps) {
  const range = getPageRange(page, pageCount, siblings);
  const current = Math.min(Math.max(1, page), Math.max(1, pageCount));
  return (
    <nav aria-label="Pagination" {...rest} className={cx("au-pagination", className)}>
      {info ? <span className="au-pagination__info">{info}</span> : <span className="au-pagination__info" />}
      <button
        type="button"
        className="au-pagination__btn"
        aria-label="Previous page"
        disabled={current <= 1}
        onClick={() => onPageChange(current - 1)}
      >
        <Icon name="arrow-left" />
      </button>
      <ul className="au-pagination__list">
        {range.map((entry, index) =>
          entry === "gap" ? (
            <li key={`gap-${index}`}>
              <span className="au-pagination__gap" aria-hidden="true">
                &hellip;
              </span>
            </li>
          ) : (
            <li key={entry}>
              <button
                type="button"
                className="au-pagination__btn"
                aria-label={`Page ${entry}`}
                aria-current={entry === current ? "page" : undefined}
                onClick={() => onPageChange(entry)}
              >
                {entry}
              </button>
            </li>
          ),
        )}
      </ul>
      <button
        type="button"
        className="au-pagination__btn"
        aria-label="Next page"
        disabled={current >= pageCount}
        onClick={() => onPageChange(current + 1)}
      >
        <Icon name="arrow" />
      </button>
    </nav>
  );
}

/* -------------------------------------------------------------- LoadMore */

export interface LoadMoreProps extends Omit<HTMLAttributes<HTMLDivElement>, "onClick"> {
  onLoadMore: () => void;
  loading?: boolean;
  /** Hides the control when there is nothing more to load. */
  hasMore?: boolean;
  shown?: number;
  total?: number;
  label?: ReactNode;
}

export function LoadMore({ onLoadMore, loading, hasMore = true, shown, total, label = "Load more", className, ...rest }: LoadMoreProps) {
  if (!hasMore) return null;
  return (
    <div {...rest} className={cx("au-loadmore", className)}>
      <Button variant="secondary" size="sm" loading={loading} onClick={onLoadMore}>
        {label}
        <Icon name="arrow-down" />
      </Button>
      {shown !== undefined ? (
        <span aria-live="polite">
          {shown}
          {total !== undefined ? ` of ${total}` : ""} shown
        </span>
      ) : null}
    </div>
  );
}
