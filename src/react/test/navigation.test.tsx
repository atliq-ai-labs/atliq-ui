import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Breadcrumb, LoadMore, Pagination, getPageRange } from "../src";

describe("getPageRange", () => {
  it("lists every page when there are few", () => {
    expect(getPageRange(1, 1)).toEqual([1]);
    expect(getPageRange(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("keeps a constant width with gaps", () => {
    expect(getPageRange(1, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(getPageRange(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(getPageRange(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
    expect(getPageRange(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    expect(getPageRange(20, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
    expect(getPageRange(17, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });
  it("clamps out-of-range input", () => {
    expect(getPageRange(99, 20)).toEqual(getPageRange(20, 20));
    expect(getPageRange(-4, 20)).toEqual(getPageRange(1, 20));
  });
});

describe("Pagination", () => {
  it("marks the current page and reports page changes", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={2} pageCount={7} onPageChange={onPageChange} info="Showing 21 to 40 of 128" />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByText("Showing 21 to 40 of 128")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Page 3" })).not.toHaveAttribute("aria-current");
    await user.click(screen.getByRole("button", { name: "Page 5" }));
    expect(onPageChange).toHaveBeenLastCalledWith(5);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
    await user.click(screen.getByRole("button", { name: "Previous page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });

  it("disables previous on the first page and next on the last", () => {
    const { rerender } = render(<Pagination page={1} pageCount={3} onPageChange={() => undefined} />);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
    rerender(<Pagination page={3} pageCount={3} onPageChange={() => undefined} />);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("renders gaps for long ranges", () => {
    const { container } = render(<Pagination page={10} pageCount={20} onPageChange={() => undefined} />);
    expect(container.querySelectorAll(".au-pagination__gap")).toHaveLength(2);
  });
});

describe("Breadcrumb", () => {
  it("links the ancestors and marks the last item as the current page", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Breadcrumb
        items={[{ label: "Agents", href: "/agents" }, { label: "Order status agent", onClick }, { label: "Run run_4821" }]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toHaveClass("au-breadcrumb");
    expect(screen.getByRole("link", { name: "Agents" })).toHaveAttribute("href", "/agents");
    await user.click(screen.getByRole("link", { name: "Order status agent" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Run run_4821")).toHaveAttribute("aria-current", "page");
  });

  it("uses renderLink for router links", () => {
    render(
      <Breadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Here" }]}
        renderLink={({ item, current, children }) => (
          <a data-router href={item.href ?? "#"} aria-current={current ? "page" : undefined}>
            {children}
          </a>
        )}
      />,
    );
    expect(document.querySelectorAll("a[data-router]")).toHaveLength(2);
    expect(screen.getByText("Here")).toHaveAttribute("aria-current", "page");
  });
});

describe("LoadMore", () => {
  it("calls onLoadMore, shows counts and hides when there is nothing more", async () => {
    const user = userEvent.setup();
    const onLoadMore = vi.fn();
    const { rerender, container } = render(<LoadMore onLoadMore={onLoadMore} shown={20} total={128} />);
    expect(screen.getByText("20 of 128 shown")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<LoadMore onLoadMore={onLoadMore} loading shown={20} total={128} />);
    const busy = screen.getByRole("button", { name: "Load more" });
    expect(busy).toHaveAttribute("aria-busy", "true");
    await user.click(busy);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<LoadMore onLoadMore={onLoadMore} hasMore={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
