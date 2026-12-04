import { Fragment, useEffect, useId } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";
import { Kbd } from "./Badge";
import { Mark } from "./Layout";
import { ThemeToggle } from "./ThemeToggle";

export interface NavItem {
  id: string;
  label: ReactNode;
  href: string;
}

export interface NavLinkRenderProps {
  item: NavItem;
  active: boolean;
  /** Put this on your link element: it includes `is-active` when active. */
  className: string;
  /** The label wrapped in the span that carries the underline. */
  children: ReactNode;
}

export interface AppShellProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Product name in the top bar, e.g. "AgentBuilder". */
  product: string;
  brandHref?: string;
  navItems?: NavItem[];
  /** The current id, path or predicate decides which link is active. */
  activeId?: string;
  activePath?: string;
  isActive?: (item: NavItem) => boolean;
  /** Render links through your router (React Router's NavLink, for example). */
  renderLink?: (props: NavLinkRenderProps) => ReactNode;
  /** Vertical caption on the left edge (default "Atliq AI · <product>"). */
  sideLabel?: string;
  /** Called by the palette hint button (Ctrl K). Omit to hide the hint. */
  onOpenPalette?: () => void;
  paletteKeys?: string[];
  /** Extra controls before the theme dot. */
  actions?: ReactNode;
  /** The account menu (an Avatar or Menu trigger). */
  account?: ReactNode;
  footer?: ReactNode;
  /** Sets `class="au-body"` on <body> so the base styles apply (default true). */
  applyBodyClass?: boolean;
  children: ReactNode;
}

function defaultIsActive(item: NavItem, activePath: string | undefined, activeId: string | undefined): boolean {
  if (activeId !== undefined) return item.id === activeId;
  if (activePath === undefined) return false;
  if (item.href === "/") return activePath === "/";
  return activePath === item.href || activePath.startsWith(`${item.href}/`);
}

/**
 * The app frame: a sticky top bar (mark, wordmark, product, navigation, palette hint, theme dot, account),
 * the vertical side label, a skip link and the main region.
 */
export function AppShell({
  product,
  brandHref = "/",
  navItems = [],
  activeId,
  activePath,
  isActive,
  renderLink,
  sideLabel,
  onOpenPalette,
  paletteKeys = ["Ctrl", "K"],
  actions,
  account,
  footer,
  applyBodyClass = true,
  className,
  children,
  ...rest
}: AppShellProps) {
  const mainId = `au-main-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    if (!applyBodyClass) return undefined;
    const had = document.body.classList.contains("au-body");
    document.body.classList.add("au-body");
    return () => {
      if (!had) document.body.classList.remove("au-body");
    };
  }, [applyBodyClass]);

  return (
    <div {...rest} className={cx("au-shell au-root", className)}>
      <a className="au-skip" href={`#${mainId}`}>
        Skip to content
      </a>
      <header className="au-topbar">
        <div className="au-topbar__inner">
          <a className="au-topbar__brand" href={brandHref} aria-label={`Atliq AI ${product}, home`}>
            <Mark />
            <span className="au-topbar__wordmark">Atliq AI</span>
            <span className="au-topbar__product">{product}</span>
          </a>
          {navItems.length > 0 ? (
            <nav className="au-topbar__nav" aria-label="Primary">
              {navItems.map((item) => {
                const active = isActive ? isActive(item) : defaultIsActive(item, activePath, activeId);
                const linkClass = cx("au-topbar__link", active && "is-active");
                const label = <span>{item.label}</span>;
                if (renderLink) return <Fragment key={item.id}>{renderLink({ item, active, className: linkClass, children: label })}</Fragment>;
                return (
                  <a key={item.id} href={item.href} className={linkClass} aria-current={active ? "page" : undefined}>
                    {label}
                  </a>
                );
              })}
            </nav>
          ) : null}
          <div className="au-topbar__actions">
            {onOpenPalette ? (
              <button type="button" className="au-topbar__cmd" aria-label="Open command palette" onClick={onOpenPalette}>
                <span className="au-hide-sm">Search</span>
                <Kbd>{paletteKeys.join(" ")}</Kbd>
              </button>
            ) : null}
            {actions}
            <ThemeToggle />
            {account}
          </div>
        </div>
      </header>
      <div className="au-sidelabel" aria-hidden="true">
        {sideLabel ?? `Atliq AI · ${product}`}
      </div>
      <main id={mainId} className="au-main" tabIndex={-1}>
        {children}
      </main>
      {footer}
    </div>
  );
}

export interface PageProps extends HTMLAttributes<HTMLDivElement> {
  /** Narrow (880px) instead of the full 1280px. */
  narrow?: boolean;
}

/** The width-constrained page container with the 24px gutter. */
export function Page({ narrow, className, ...rest }: PageProps) {
  return <div {...rest} className={cx("au-container au-page", narrow && "au-container--narrow", className)} />;
}
