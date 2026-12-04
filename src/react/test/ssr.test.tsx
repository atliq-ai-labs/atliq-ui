// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  AppShell,
  Banner,
  Button,
  CodeBlock,
  CodeEditor,
  CommandPalette,
  ConfirmDialog,
  DataTable,
  Dialog,
  Drawer,
  EmptyState,
  FileDropzone,
  FileTree,
  Halftone,
  Hero,
  JsonViewer,
  Menu,
  NodeCard,
  PageHeader,
  Panel,
  SearchField,
  Segmented,
  Stepper,
  Tabs,
  ThemeToggle,
  Timeline,
  ToastProvider,
  Tooltip,
} from "../src";

describe("server rendering", () => {
  it("runs in an environment without window or document", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it("renders the whole kit to a string without touching browser globals", () => {
    const html = renderToString(
      <ToastProvider>
        <AppShell product="AgentBuilder" navItems={[{ id: "a", label: "Agents", href: "/agents" }]} activePath="/agents" onOpenPalette={() => undefined}>
          <PageHeader title="Agents" eyebrow="01" actions={<Button variant="primary">New</Button>} />
          <Hero title="Hello" />
          <Panel title="Panel" fig="Fig. 1.">
            <Tabs aria-label="Tabs" items={[{ value: "a", label: "A", content: "Panel A" }]} />
            <Segmented aria-label="Seg" options={[{ value: "a", label: "A" }]} />
            <SearchField label="Search" />
            <Tooltip content="Tip">
              <button type="button">Hover</button>
            </Tooltip>
            <Menu label="Menu" trigger={<Button>Open</Button>} items={[{ label: "One" }]} />
            <DataTable columns={[{ key: "a", header: "A", sortable: true }]} rows={[{ a: 1 }]} rowKey={(r) => String(r.a)} selectionMode="multiple" />
            <Stepper aria-label="Steps" steps={[{ id: "a", label: "A", status: "done" }]} />
            <Timeline events={[{ id: "1", title: "Start", status: "succeeded" }]} />
            <NodeCard type="llm" title="Node" status="running" inputs outputs />
            <FileTree aria-label="Files" nodes={[{ id: "a", label: "a", children: [{ id: "b", label: "b" }] }]} defaultExpandedIds={["a"]} />
            <JsonViewer value={{ a: [1, 2] }} />
            <CodeBlock language="json" code='{"a": 1}' lineNumbers />
            <CodeEditor ariaLabel="Editor" value="a: 1" language="yaml" />
            <FileDropzone accept={[".md"]} />
            <EmptyState title="Empty" />
            <Banner title="Heads up" />
            <Halftone />
            <ThemeToggle />
          </Panel>
          <Dialog open={false} onClose={() => undefined} title="Closed" />
          <ConfirmDialog open={false} onClose={() => undefined} onConfirm={() => undefined} title="Closed" />
          <Drawer open={false} onClose={() => undefined} title="Closed" />
          <CommandPalette open={false} onOpenChange={() => undefined} items={[]} />
        </AppShell>
      </ToastProvider>,
    );
    expect(html).toContain("au-topbar");
    expect(html).toContain("au-node--llm");
    expect(html).toContain('role="tablist"');
    expect(html).toContain("au-tree");
    expect(html).toContain('aria-label="Notifications"');
  });
});
