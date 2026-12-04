import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  AppShell,
  Banner,
  Button,
  EmptyState,
  Figure,
  Hero,
  Icon,
  KeyValue,
  List,
  ListRow,
  Mark,
  Metric,
  Page,
  PageHeader,
  Panel,
  Section,
  Skeleton,
  SkeletonStack,
  Stat,
  StatGrid,
  Toolbar,
} from "../src";

describe("Panel, PageHeader and Section", () => {
  it("Panel renders a captioned, labelled region with actions and a footer", () => {
    render(
      <Panel fig="Fig. 3." title="Run timeline" actions={<Button size="sm">Expand</Button>} footer="12 events">
        <p>Body</p>
      </Panel>,
    );
    const panel = screen.getByRole("region", { name: "Run timeline" });
    expect(panel).toHaveClass("au-panel");
    expect(screen.getByText("Fig. 3.")).toHaveClass("au-panel__fig");
    expect(screen.getByText("Run timeline")).toHaveClass("au-panel__title");
    expect(within(panel).getByRole("button", { name: "Expand" })).toBeInTheDocument();
    expect(screen.getByText("12 events")).toHaveClass("au-panel__footer");
    expect(screen.getByText("Body").parentElement).toHaveClass("au-panel__body");
  });

  it("Panel variants and flush body", () => {
    const { container } = render(
      <Panel variant="inverse" flush>
        x
      </Panel>,
    );
    expect(container.firstElementChild).toHaveClass("au-panel--inverse", "au-panel--flush");
    expect(container.querySelector(".au-panel__caption")).not.toBeInTheDocument();
  });

  it("PageHeader has an h1, an optional second line, a description and actions", () => {
    render(<PageHeader eyebrow="01 — Agents" title="Agents" title2="and their runs" description="Build and publish." actions={<Button variant="primary">New agent</Button>} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveClass("au-page-header__title");
    expect(within(heading).getByText("and their runs")).toHaveClass("au-page-header__title-2");
    expect(screen.getByText("01 — Agents")).toHaveClass("au-page-header__eyebrow");
    expect(screen.getByText("Build and publish.")).toHaveClass("au-page-header__desc");
    expect(screen.getByRole("button", { name: "New agent" })).toBeInTheDocument();
  });

  it("Section is a labelled region with a number", () => {
    render(
      <Section num="02" title="Recent runs" aside="24 in the last hour">
        <p>Content</p>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Recent runs" })).toHaveClass("au-section");
    expect(screen.getByText("02")).toHaveClass("au-section__num");
    expect(screen.getByRole("heading", { level: 2, name: "Recent runs" })).toBeInTheDocument();
  });
});

describe("Stats, rows, key-value, figure, toolbar", () => {
  it("StatGrid, Stat and Metric", () => {
    const { container } = render(
      <>
        <StatGrid boxed cells="sm">
          <Stat label="Runs today" value="1,284" note="since 00:00" />
          <Stat label="Median latency" value="1.82" unit="s" />
          <Stat label="Latest" value="run_4821" mono />
        </StatGrid>
        <Metric label="Documents" value="48,210" />
      </>,
    );
    expect(container.querySelector(".au-stat-grid")).toHaveClass("au-stat-grid--boxed", "au-stat-grid--sm");
    expect(container.querySelectorAll(".au-stat")).toHaveLength(3);
    expect(screen.getByText("s")).toHaveClass("au-stat__unit");
    expect(screen.getByText("run_4821")).toHaveClass("au-stat__value--mono");
    expect(container.querySelector(".au-metric")).toBeInTheDocument();
  });

  it("ListRow renders a link, a button or a div depending on props", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container } = render(
      <List>
        <ListRow href="/agents/1" title="Order status agent" description="Answers questions" lead="01" meta={<span>Published</span>} />
        <ListRow title="Open picker" onClick={onClick} />
        <ListRow title="Static row" />
        <ListRow href="/x" title="Selected row" selected />
      </List>,
    );
    const link = screen.getByRole("link", { name: /Order status agent/ });
    expect(link).toHaveAttribute("href", "/agents/1");
    expect(link.querySelector(".au-list-row__arrow")).toBeInTheDocument();
    expect(within(link).getByText("01")).toHaveClass("au-list-row__lead");
    await user.click(screen.getByRole("button", { name: /Open picker/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(container.querySelector("div.au-list-row")).toHaveTextContent("Static row");
    expect(container.querySelector("div.au-list-row .au-list-row__arrow")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Selected row/ })).toHaveClass("is-selected");
    expect(screen.getByRole("link", { name: /Selected row/ })).toHaveAttribute("aria-current", "true");
  });

  it("KeyValue renders a definition list", () => {
    render(<KeyValue stacked items={[{ key: "Run id", value: "run_4821", mono: true }, { key: "Duration", value: "1.82 s" }]} />);
    const dl = document.querySelector("dl") as HTMLElement;
    expect(dl).toHaveClass("au-kv", "au-kv--stacked");
    expect(within(dl).getAllByRole("term")).toHaveLength(2);
    expect(screen.getByText("run_4821")).toHaveClass("au-mono");
  });

  it("Figure and Toolbar", () => {
    render(
      <>
        <Figure fig="Fig. 2." caption="Dithered field">
          <div>art</div>
        </Figure>
        <Toolbar end={<Button>Export</Button>}>
          <input aria-label="filter" />
        </Toolbar>
      </>,
    );
    expect(screen.getByText(/Dithered field/)).toHaveClass("au-figcaption");
    expect(screen.getByText(/Dithered field/)).toHaveTextContent("Fig. 2. Dithered field");
    expect(screen.getByRole("button", { name: "Export" }).parentElement).toHaveClass("au-toolbar__end");
  });

  it("Mark and Icon are decorative unless labelled", () => {
    const { container } = render(
      <>
        <Mark large />
        <Icon name="check" />
        <Icon name="info" label="Information" size="lg" />
      </>,
    );
    expect(container.querySelector(".au-mark")).toHaveClass("au-mark--lg");
    expect(container.querySelector(".au-ic--check")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("img", { name: "Information" })).toHaveClass("au-ic--info", "au-ic--lg");
  });
});

describe("EmptyState, Skeleton, Banner and Hero", () => {
  it("EmptyState names the next step, offers actions and suggestions", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    const { container } = render(
      <EmptyState
        eyebrow="Collections"
        title="No collections yet"
        description="Add your first files."
        actions={<Button variant="primary" onClick={onCreate}>Create a collection</Button>}
        suggestions={[{ title: "Upload PDFs", description: "Drag files in", href: "/upload" }]}
      />,
    );
    expect(screen.getByRole("heading", { name: "No collections yet" })).toHaveClass("au-empty__title");
    await user.click(screen.getByRole("button", { name: "Create a collection" }));
    expect(onCreate).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /Upload PDFs/ })).toHaveAttribute("href", "/upload");
    expect(container.querySelector(".au-empty__art canvas")).toBeInTheDocument();
  });

  it("EmptyState compact has no art", () => {
    const { container } = render(<EmptyState compact title="No approvals waiting" />);
    expect(container.querySelector(".au-empty--compact")).toBeInTheDocument();
    expect(container.querySelector(".au-empty__art")).not.toBeInTheDocument();
  });

  it("Skeleton is hidden from assistive tech and SkeletonStack announces loading", () => {
    const { container } = render(
      <SkeletonStack label="Loading runs">
        <Skeleton variant="title" />
        <Skeleton width="75%" />
      </SkeletonStack>,
    );
    const stack = screen.getByRole("status");
    expect(stack).toHaveAttribute("aria-busy", "true");
    expect(stack).toHaveTextContent("Loading runs");
    const skeletons = container.querySelectorAll(".au-skeleton");
    expect(skeletons).toHaveLength(2);
    expect(skeletons[0]).toHaveAttribute("aria-hidden", "true");
    expect(skeletons[0]).toHaveClass("au-skeleton--title");
    expect(skeletons[1]).toHaveStyle({ width: "75%" });
  });

  it("Banner uses role alert for urgent variants and status for notes, and can be dismissed", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { rerender } = render(
      <Banner title="3 runs are waiting" actions={<a href="/approvals">Review</a>} onDismiss={onDismiss}>
        The oldest has waited 2 hours.
      </Banner>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass("au-banner");
    expect(alert).toHaveTextContent("3 runs are waiting");
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    rerender(<Banner variant="note" title="Draft saved" />);
    expect(screen.getByRole("status")).toHaveClass("au-banner--note");
    rerender(<Banner variant="hatch" title="Index down" />);
    expect(screen.getByRole("alert")).toHaveClass("au-banner--hatch");
    rerender(<Banner variant="success" title="Indexed" />);
    expect(screen.getByRole("status")).toHaveClass("au-banner--success");
  });

  it("Hero renders the title, lede, actions and a halftone canvas", () => {
    const { container } = render(<Hero eyebrow="00" title="Black and white," title2="on purpose." lede="Quiet." actions={<Button variant="primary">Go</Button>} fig="Fig. 0." />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("au-hero__title");
    expect(container.querySelector(".au-hero__title-2")).toHaveTextContent("on purpose.");
    expect(container.querySelector(".au-hero__art canvas")).toBeInTheDocument();
    expect(screen.getByText("Fig. 0.")).toHaveClass("au-hero__fig");
  });
});

describe("AppShell", () => {
  const navItems = [
    { id: "agents", label: "Agents", href: "/agents" },
    { id: "runs", label: "Runs", href: "/runs" },
    { id: "tools", label: "Tools", href: "/tools" },
  ];

  it("renders the top bar, navigation, side label, skip link and main content", () => {
    render(
      <AppShell product="AgentBuilder" navItems={navItems} activePath="/runs/run_1">
        <Page>
          <p>Content</p>
        </Page>
      </AppShell>,
    );
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
    expect(within(nav).getByRole("link", { name: "Runs" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Runs" })).toHaveClass("au-topbar__link", "is-active");
    expect(within(nav).getByRole("link", { name: "Agents" })).not.toHaveAttribute("aria-current");
    expect(screen.getByText("AgentBuilder")).toHaveClass("au-topbar__product");
    expect(screen.getByText("Atliq AI")).toHaveClass("au-topbar__wordmark");
    expect(screen.getByText(/Atliq AI · AgentBuilder/)).toHaveClass("au-sidelabel");
    const main = screen.getByRole("main");
    expect(main).toHaveTextContent("Content");
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", `#${main.id}`);
    expect(screen.getByRole("button", { name: /Switch to/ })).toHaveClass("au-theme-dot");
    expect(document.body).toHaveClass("au-body");
  });

  it("uses renderLink for router links and passes the active state and class", () => {
    const renderLink = vi.fn(({ item, active, className, children }) => (
      <a data-router="true" href={item.href} className={className} aria-current={active ? "page" : undefined}>
        {children}
      </a>
    ));
    render(
      <AppShell product="Enterprise RAG" navItems={navItems} activeId="tools" renderLink={renderLink}>
        <p>Page</p>
      </AppShell>,
    );
    expect(renderLink).toHaveBeenCalledTimes(3);
    expect(document.querySelectorAll("a[data-router]")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveClass("is-active");
    expect(renderLink.mock.calls.filter(([p]) => p.active)).toHaveLength(1);
  });

  it("supports isActive, the palette hint, actions and the account slot", async () => {
    const user = userEvent.setup();
    const onOpenPalette = vi.fn();
    render(
      <AppShell
        product="AgentBuilder"
        navItems={navItems}
        isActive={(item) => item.id === "agents"}
        onOpenPalette={onOpenPalette}
        actions={<button type="button">Help</button>}
        account={<button type="button" aria-label="Account menu">NW</button>}
        sideLabel="Custom label"
      >
        x
      </AppShell>,
    );
    expect(screen.getByRole("link", { name: "Agents" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Open command palette" }));
    expect(onOpenPalette).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Help" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account menu" })).toBeInTheDocument();
    expect(screen.getByText("Custom label")).toHaveClass("au-sidelabel");
  });

  it("removes the body class it added when it unmounts", () => {
    const { unmount } = render(<AppShell product="X">x</AppShell>);
    expect(document.body).toHaveClass("au-body");
    unmount();
    expect(document.body).not.toHaveClass("au-body");
  });
});
