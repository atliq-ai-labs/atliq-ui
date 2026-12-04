import { useId } from "react";
import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";

/* ------------------------------------------------------------------ Mark */

export interface MarkProps extends HTMLAttributes<HTMLSpanElement> {
  large?: boolean;
}

/** The Atliq mark: a ring with a solid lower-right quarter, drawn in currentColor. */
export function Mark({ large, className, ...rest }: MarkProps) {
  return <span {...rest} aria-hidden="true" className={cx("au-mark", large && "au-mark--lg", className)} />;
}

/* ----------------------------------------------------------------- Panel */

export type PanelVariant = "default" | "inverse" | "dashed" | "plain";

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Figure number, e.g. "Fig. 3." */
  fig?: ReactNode;
  title?: ReactNode;
  /** Right-aligned actions in the caption row. */
  actions?: ReactNode;
  footer?: ReactNode;
  variant?: PanelVariant;
  /** No padding in the body (tables, lists). */
  flush?: boolean;
  /** Larger body padding. */
  roomy?: boolean;
  as?: ElementType;
}

const PANEL_VARIANT: Record<PanelVariant, string | false> = {
  default: false,
  inverse: "au-panel--inverse",
  dashed: "au-panel--dashed",
  plain: "au-panel--plain",
};

/** A boxed panel with an optional mono caption row (`Fig. 3. Run timeline`). Panels never nest more than one level. */
export function Panel({ fig, title, actions, footer, variant = "default", flush, roomy, as, className, children, ...rest }: PanelProps) {
  const titleId = useId();
  const Tag: ElementType = as ?? "section";
  const hasCaption = fig !== undefined || title !== undefined || actions !== undefined;
  return (
    <Tag
      {...rest}
      aria-labelledby={rest["aria-labelledby"] ?? (title !== undefined ? titleId : undefined)}
      className={cx("au-panel", PANEL_VARIANT[variant], flush && "au-panel--flush", className)}
    >
      {hasCaption ? (
        <div className="au-panel__caption">
          {fig !== undefined ? <span className="au-panel__fig">{fig}</span> : null}
          {title !== undefined ? (
            <span className="au-panel__title" id={titleId}>
              {title}
            </span>
          ) : null}
          {actions !== undefined ? <span className="au-panel__actions">{actions}</span> : null}
        </div>
      ) : null}
      <div className={cx("au-panel__body", roomy && "au-panel__body--lg")}>{children}</div>
      {footer !== undefined ? <div className="au-panel__footer">{footer}</div> : null}
    </Tag>
  );
}

/* ------------------------------------------------------------ PageHeader */

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Mono eyebrow with a section number, e.g. "01 — Agents". */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** A quieter second line. */
  title2?: ReactNode;
  description?: ReactNode;
  /** The primary action, right-aligned on desktop and below on phones. */
  actions?: ReactNode;
  ruled?: boolean;
}

/** Eyebrow, 44px italic serif title, a one-line description and the primary action. Answers: where am I, what next? */
export function PageHeader({ eyebrow, title, title2, description, actions, ruled, className, ...rest }: PageHeaderProps) {
  return (
    <div {...rest} className={cx("au-page-header", ruled && "au-page-header--ruled", className)}>
      <div className="au-page-header__main">
        {eyebrow ? <span className="au-page-header__eyebrow">{eyebrow}</span> : null}
        <h1 className="au-page-header__title">
          {title}
          {title2 ? <span className="au-page-header__title-2">{title2}</span> : null}
        </h1>
        {description ? <p className="au-page-header__desc">{description}</p> : null}
      </div>
      {actions ? <div className="au-page-header__actions">{actions}</div> : null}
    </div>
  );
}

/* --------------------------------------------------------------- Section */

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Section number, e.g. "02". */
  num?: ReactNode;
  title: ReactNode;
  aside?: ReactNode;
  description?: ReactNode;
}

/** A numbered section header with a rule above. */
export function Section({ num, title, aside, description, className, children, ...rest }: SectionProps) {
  const titleId = useId();
  return (
    <section {...rest} aria-labelledby={titleId} className={cx("au-section", className)}>
      <div className="au-section__head">
        {num !== undefined ? <span className="au-section__num">{num}</span> : null}
        <h2 className="au-section__title" id={titleId}>
          {title}
        </h2>
        {aside ? <span className="au-section__aside">{aside}</span> : null}
      </div>
      {description ? <p className="au-section__desc">{description}</p> : null}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ Stats */

export interface StatGridProps extends HTMLAttributes<HTMLDivElement> {
  boxed?: boolean;
  /** Minimum cell width: sm 140px, md 180px (default), lg 240px. */
  cells?: "sm" | "md" | "lg";
}

const CELLS_CLASS: Record<"sm" | "md" | "lg", string | false> = { sm: "au-stat-grid--sm", md: false, lg: "au-stat-grid--2" };

export function StatGrid({ boxed, cells = "md", className, ...rest }: StatGridProps) {
  return <div {...rest} className={cx("au-stat-grid", boxed && "au-stat-grid--boxed", CELLS_CLASS[cells], className)} />;
}

export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  note?: ReactNode;
  /** Mono value, for ids. */
  mono?: boolean;
}

/** Mono caps label above a 28px serif value. No deltas. */
export function Stat({ label, value, unit, note, mono, className, ...rest }: StatProps) {
  return (
    <div {...rest} className={cx("au-stat", className)}>
      <span className="au-stat__label">{label}</span>
      <span className={cx("au-stat__value", mono && "au-stat__value--mono")}>
        {value}
        {unit ? <span className="au-stat__unit">{unit}</span> : null}
      </span>
      {note ? <span className="au-stat__note">{note}</span> : null}
    </div>
  );
}

/** A standalone big number with its label. */
export function Metric({ label, value, unit, note, mono, className, ...rest }: StatProps) {
  return (
    <div {...rest} className={cx("au-metric", className)}>
      <span className="au-stat__label">{label}</span>
      <span className={cx("au-stat__value", mono && "au-stat__value--mono")}>
        {value}
        {unit ? <span className="au-stat__unit">{unit}</span> : null}
      </span>
      {note ? <span className="au-stat__note">{note}</span> : null}
    </div>
  );
}

/* -------------------------------------------------------------- ListRow */

export function List({ panel, className, ...rest }: HTMLAttributes<HTMLDivElement> & { panel?: boolean }) {
  return <div {...rest} className={cx("au-list", panel && "au-list--panel", className)} />;
}

export interface ListRowProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title: ReactNode;
  description?: ReactNode;
  /** Mono text at the left, e.g. "01". */
  lead?: ReactNode;
  /** Right side, before the arrow (badges, counts). */
  meta?: ReactNode;
  href?: string;
  /** Force an element. Default: `a` with href, `button` with onClick, otherwise `div`. */
  as?: "a" | "button" | "div" | "li";
  /** Show the nudging arrow (default: when the row is a link or button). */
  arrow?: boolean;
  selected?: boolean;
  target?: string;
  rel?: string;
}

/** A hairline row: title, description and a `→` that nudges on hover. The whole row is the link. */
export function ListRow({ title, description, lead, meta, href, as, arrow, selected, className, onClick, children, ...rest }: ListRowProps) {
  const tag = as ?? (href !== undefined ? "a" : onClick ? "button" : "div");
  const Tag: ElementType = tag;
  const interactive = tag === "a" || tag === "button";
  const extra: { href?: string; type?: "button" } = tag === "a" ? { href } : tag === "button" ? { type: "button" } : {};
  return (
    <Tag
      {...rest}
      {...extra}
      aria-current={selected && interactive ? "true" : undefined}
      onClick={onClick}
      className={cx("au-list-row", selected && "is-selected", className)}
    >
      {lead ? <span className="au-list-row__lead">{lead}</span> : null}
      <span className="au-list-row__main">
        <span className="au-list-row__title">{title}</span>
        {description ? <span className="au-list-row__desc">{description}</span> : null}
        {children}
      </span>
      {meta ? <span className="au-list-row__meta">{meta}</span> : null}
      {(arrow ?? interactive) ? <span className="au-list-row__arrow" aria-hidden="true" /> : null}
    </Tag>
  );
}

/* ------------------------------------------------------------- KeyValue */

export interface KeyValueItem {
  key: ReactNode;
  value: ReactNode;
  mono?: boolean;
}

export interface KeyValueProps extends HTMLAttributes<HTMLDListElement> {
  items: KeyValueItem[];
  stacked?: boolean;
  /** Mono values. */
  mono?: boolean;
}

/** A definition list: mono caps keys, 13px values, hairline rows. */
export function KeyValue({ items, stacked, mono, className, ...rest }: KeyValueProps) {
  return (
    <dl {...rest} className={cx("au-kv", stacked && "au-kv--stacked", mono && "au-kv--mono", className)}>
      {items.map((item, index) => (
        <div key={index}>
          <dt>{item.key}</dt>
          <dd className={item.mono ? "au-mono" : undefined}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* --------------------------------------------------------------- Figure */

export interface FigureProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** "Fig. 2." prefix. */
  fig?: ReactNode;
  caption?: ReactNode;
}

export function Figure({ fig, caption, className, children, ...rest }: FigureProps) {
  return (
    <figure {...rest} className={cx("au-figure", className)}>
      {children}
      {caption || fig ? (
        <figcaption className="au-figcaption">
          {fig ? <>{fig} </> : null}
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/* -------------------------------------------------------------- Toolbar */

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** Right-aligned content. */
  end?: ReactNode;
}

/** A wrapping filter bar above tables: search, segmented control, actions. */
export function Toolbar({ end, className, children, ...rest }: ToolbarProps) {
  return (
    <div {...rest} className={cx("au-toolbar", className)}>
      {children}
      {end ? <div className="au-toolbar__end">{end}</div> : null}
    </div>
  );
}
