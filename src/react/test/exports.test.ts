import { describe, expect, it } from "vitest";
import * as ui from "../src/index";

const COMPONENTS = [
  "AppShell",
  "Avatar",
  "AvatarGroup",
  "Badge",
  "Banner",
  "Breadcrumb",
  "Button",
  "Checkbox",
  "Chip",
  "CodeBlock",
  "CodeEditor",
  "CommandPalette",
  "ConfirmDialog",
  "DataTable",
  "Dialog",
  "Drawer",
  "EmptyState",
  "Figure",
  "FileDropzone",
  "FileTree",
  "FormField",
  "Halftone",
  "Hero",
  "Icon",
  "IconButton",
  "Input",
  "JsonViewer",
  "Kbd",
  "KbdSeq",
  "KeyValue",
  "List",
  "ListRow",
  "LoadMore",
  "Mark",
  "Menu",
  "Metric",
  "NodeCard",
  "Page",
  "PageHeader",
  "Pagination",
  "Panel",
  "ProgressBar",
  "Radio",
  "RadioGroup",
  "SearchField",
  "Section",
  "Segmented",
  "Select",
  "Skeleton",
  "SkeletonStack",
  "Stat",
  "StatGrid",
  "StatusBadge",
  "Stepper",
  "Switch",
  "TBody",
  "TD",
  "TH",
  "THead",
  "TR",
  "Tab",
  "TabList",
  "TabPanel",
  "Table",
  "Tabs",
  "Tag",
  "TagList",
  "Textarea",
  "ThemeToggle",
  "Timeline",
  "ToastProvider",
  "Toolbar",
  "Tooltip",
];

const HOOKS_AND_HELPERS = [
  "useHotkeys",
  "useToast",
  "useTheme",
  "useSort",
  "useFormField",
  "useFormFieldContext",
  "useOverlay",
  "sortRows",
  "nextSortDirection",
  "defaultCompare",
  "getPageRange",
  "fuzzyFilter",
  "fuzzyScore",
  "parseCombo",
  "matchesCombo",
  "highlightJson",
  "highlightYaml",
  "tokenizeJson",
  "tokenizeYaml",
  "validateJson",
  "validateYaml",
  "validateFile",
  "renderHalftone",
  "startHalftone",
  "copyToClipboard",
  "cx",
  "formatBytes",
];

describe("public API", () => {
  it.each(COMPONENTS)("exports the component %s", (name) => {
    const value = (ui as Record<string, unknown>)[name];
    expect(value, name).toBeDefined();
    // Function components or forwardRef/memo objects.
    expect(["function", "object"]).toContain(typeof value);
  });

  it.each(HOOKS_AND_HELPERS)("exports %s as a function", (name) => {
    expect(typeof (ui as Record<string, unknown>)[name], name).toBe("function");
  });

  it("covers every runtime export with this list", () => {
    const listed = new Set([...COMPONENTS, ...HOOKS_AND_HELPERS]);
    const extra = Object.keys(ui).filter((name) => !listed.has(name));
    // Constants and small utilities that are not components.
    expect(extra.sort()).toEqual(
      [
        "BAYER_8",
        "DEFAULT_HALFTONE",
        "ICON_NAMES",
        "NODE_TYPES",
        "NODE_TYPE_LABELS",
        "STATUS_LABELS",
        "THEME_STORAGE_KEY",
        "diffRange",
        "getResolvedTheme",
        "getThemePreference",
        "initialsOf",
        "renderTokens",
        "setThemePreference",
        "splitTokenLines",
      ].sort(),
    );
  });
});
