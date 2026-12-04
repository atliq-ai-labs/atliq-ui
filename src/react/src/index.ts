// @atliq/ui: the React components of the Atliq design system.
// Import the shared stylesheet once in your app:  import "@atliq/ui/styles.css";

export { cx, formatBytes } from "./utils";
export { useOverlay } from "./overlay";

export { Icon, ICON_NAMES } from "./components/Icon";
export type { IconName, IconProps, IconSize } from "./components/Icon";

export { Button, IconButton } from "./components/Button";
export type { ButtonProps, ButtonSize, ButtonVariant, IconButtonProps } from "./components/Button";

export { FormField, useFormField, useFormFieldContext } from "./components/FormField";
export type { FormFieldControlProps, FormFieldProps, UseFormFieldResult } from "./components/FormField";

export { Checkbox, Input, Radio, RadioGroup, Select, Switch, Textarea } from "./components/Controls";
export type { CheckboxProps, InputProps, RadioGroupProps, RadioProps, SelectProps, SwitchProps, TextareaProps } from "./components/Controls";

export { Segmented } from "./components/Segmented";
export type { SegmentedOption, SegmentedProps } from "./components/Segmented";

export { SearchField } from "./components/SearchField";
export type { SearchFieldProps } from "./components/SearchField";

export { Avatar, AvatarGroup, Badge, Chip, Kbd, KbdSeq, STATUS_LABELS, StatusBadge, Tag, TagList, initialsOf } from "./components/Badge";
export type { AvatarProps, BadgeProps, BadgeVariant, ChipProps, KbdSeqProps, StatusBadgeProps, StatusKey, TagProps } from "./components/Badge";

export { Tab, TabList, TabPanel, Tabs } from "./components/Tabs";
export type { TabItem, TabListProps, TabPanelProps, TabProps, TabsProps } from "./components/Tabs";

export { Breadcrumb, LoadMore, Pagination, getPageRange } from "./components/Navigation";
export type { BreadcrumbItem, BreadcrumbProps, LoadMoreProps, PaginationProps } from "./components/Navigation";

export { DataTable, Table, TBody, TD, TH, THead, TR, defaultCompare, nextSortDirection, sortRows, useSort } from "./components/Table";
export type {
  AriaSort,
  Comparator,
  DataTableColumn,
  DataTableProps,
  SelectionMode,
  SortDirection,
  SortState,
  TableProps,
  TDProps,
  THProps,
  UseSortOptions,
  UseSortResult,
} from "./components/Table";

export { Figure, KeyValue, List, ListRow, Mark, Metric, PageHeader, Panel, Section, Stat, StatGrid, Toolbar } from "./components/Layout";
export type {
  FigureProps,
  KeyValueItem,
  KeyValueProps,
  ListRowProps,
  MarkProps,
  PageHeaderProps,
  PanelProps,
  PanelVariant,
  SectionProps,
  StatGridProps,
  StatProps,
  ToolbarProps,
} from "./components/Layout";

export { Stepper } from "./components/Stepper";
export type { StepperProps, StepperStep, StepStatus } from "./components/Stepper";

export { Timeline } from "./components/Timeline";
export type { TimelineEvent, TimelineProps } from "./components/Timeline";

export { ProgressBar } from "./components/ProgressBar";
export type { ProgressBarProps } from "./components/ProgressBar";

export { Tooltip } from "./components/Tooltip";
export type { TooltipProps } from "./components/Tooltip";

export { Menu } from "./components/Menu";
export type { MenuEntry, MenuItemEntry, MenuProps } from "./components/Menu";

export { ConfirmDialog, Dialog, Drawer } from "./components/Dialog";
export type { ConfirmDialogProps, DialogProps, DrawerProps } from "./components/Dialog";

export { ToastProvider, useToast } from "./components/Toast";
export type { ToastApi, ToastKind, ToastOptions, ToastProviderProps } from "./components/Toast";

export { Banner, EmptyState, Skeleton, SkeletonStack } from "./components/Feedback";
export type { BannerProps, BannerVariant, EmptyStateProps, SkeletonProps, SkeletonStackProps, SkeletonVariant } from "./components/Feedback";

export { Halftone, Hero } from "./components/Halftone";
export type { HalftoneProps, HeroProps } from "./components/Halftone";
export { BAYER_8, DEFAULT_HALFTONE, renderHalftone, startHalftone } from "./halftone-engine";
export type { HalftoneContext, HalftoneHandle, HalftoneOptions, HalftoneVariant } from "./halftone-engine";

export { CommandPalette, fuzzyFilter, fuzzyScore } from "./components/CommandPalette";
export type { CommandItem, CommandPaletteProps } from "./components/CommandPalette";
export { matchesCombo, parseCombo, useHotkeys } from "./hotkeys";
export type { HotkeyHandler, HotkeyMap, UseHotkeysOptions } from "./hotkeys";

export { ThemeToggle } from "./components/ThemeToggle";
export type { ThemeToggleProps } from "./components/ThemeToggle";
export { THEME_STORAGE_KEY, getResolvedTheme, getThemePreference, setThemePreference, useTheme } from "./theme";
export type { Theme, ThemePreference, UseThemeResult } from "./theme";

export { AppShell, Page } from "./components/AppShell";
export type { AppShellProps, NavItem, NavLinkRenderProps, PageProps } from "./components/AppShell";

export { NODE_TYPES, NODE_TYPE_LABELS, NodeCard } from "./components/NodeCard";
export type { NodeCardProps, NodeType } from "./components/NodeCard";

export { CodeEditor, diffRange } from "./components/CodeEditor";
export type { CodeEditorHandle, CodeEditorProps, CursorInfo, EditorLanguage } from "./components/CodeEditor";
export { validateJson, validateYaml } from "./validate";
export type { EditorDiagnostic } from "./validate";

export { CodeBlock, copyToClipboard, highlightJson, highlightYaml, renderTokens } from "./components/CodeBlock";
export type { CodeBlockProps } from "./components/CodeBlock";
export { splitTokenLines, tokenizeJson, tokenizeYaml } from "./highlight";
export type { CodeToken, CodeTokenType } from "./highlight";

export { FileTree } from "./components/FileTree";
export type { FileTreeNode, FileTreeProps } from "./components/FileTree";

export { FileDropzone, validateFile } from "./components/FileDropzone";
export type { DropzoneEntry, FileDropzoneProps } from "./components/FileDropzone";

export { JsonViewer } from "./components/JsonViewer";
export type { JsonViewerProps } from "./components/JsonViewer";
