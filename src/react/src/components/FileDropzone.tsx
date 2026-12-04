import { useCallback, useId, useRef, useState } from "react";
import type { DragEvent, HTMLAttributes, ReactNode } from "react";
import { cx, formatBytes } from "../utils";
import { Button, IconButton } from "./Button";
import { ProgressBar } from "./ProgressBar";

export type DropzoneEntryStatus = "ready" | "uploading" | "done" | "error";

export interface DropzoneEntry {
  id: string;
  file: File;
  status: DropzoneEntryStatus;
  /** 0 to 100. */
  progress: number;
  error?: string;
}

export interface FileDropzoneProps extends Omit<HTMLAttributes<HTMLDivElement>, "onDrop" | "onError" | "title"> {
  /** Allowed extensions (".pdf", ".md") or MIME types ("text/plain", "image/*"). Empty allows everything. */
  accept?: string[];
  /** Maximum size of one file in bytes. */
  maxSize?: number;
  /** Maximum number of accepted files in the list. */
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  title?: ReactNode;
  hint?: ReactNode;
  buttonLabel?: string;
  /** Called with the files that passed validation. */
  onFilesAccepted?: (files: File[]) => void;
  /** Called with a message per rejected file. */
  onFilesRejected?: (rejections: Array<{ file: File; reason: string }>) => void;
  /** Called when a file is removed from the list. */
  onRemove?: (file: File) => void;
  /** Uploads one file; call `onProgress(0..100)` while it runs. Resolve when done, reject to mark it failed. */
  onUpload?: (file: File, onProgress: (percent: number) => void) => Promise<void>;
  /** External progress by file name (0 to 100), for uploads you run elsewhere. */
  progress?: Record<string, number>;
}

/** Reasons a file is rejected; null when it is acceptable. */
export function validateFile(file: File, accept: string[] | undefined, maxSize: number | undefined): string | null {
  if (accept && accept.length > 0) {
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    const ok = accept.some((rule) => {
      const r = rule.trim().toLowerCase();
      if (r.startsWith(".")) return name.endsWith(r);
      if (r.endsWith("/*")) return type.startsWith(r.slice(0, -1));
      return type === r;
    });
    if (!ok) return `${file.name} is not supported. Accepted: ${accept.join(", ")}.`;
  }
  if (maxSize !== undefined && file.size > maxSize) {
    return `${file.name} is ${formatBytes(file.size)}, over the ${formatBytes(maxSize)} limit.`;
  }
  return null;
}

/**
 * Drag and drop plus a button (a real file input). Validates extension, size and count; rejected files stay in
 * the list with an `!` error until removed. Pass `onUpload` to get per-file progress.
 */
export function FileDropzone({
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled,
  title = "Drop files here",
  hint,
  buttonLabel = "Choose files",
  onFilesAccepted,
  onFilesRejected,
  onRemove,
  onUpload,
  progress,
  className,
  ...rest
}: FileDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<DropzoneEntry[]>([]);
  const [over, setOver] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const counter = useRef(0);
  const dragDepth = useRef(0);

  const patch = useCallback((id: string, change: Partial<DropzoneEntry>) => {
    setEntries((list) => list.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));
  }, []);

  const runUpload = useCallback(
    async (entry: DropzoneEntry) => {
      if (!onUpload) return;
      patch(entry.id, { status: "uploading", progress: 0 });
      try {
        await onUpload(entry.file, (percent) => patch(entry.id, { progress: Math.max(0, Math.min(100, percent)) }));
        patch(entry.id, { status: "done", progress: 100 });
      } catch (error) {
        patch(entry.id, { status: "error", error: error instanceof Error && error.message ? error.message : "Upload failed." });
      }
    },
    [onUpload, patch],
  );

  function addFiles(files: File[]) {
    if (disabled || files.length === 0) return;
    const rejected: Array<{ file: File; reason: string }> = [];
    const accepted: File[] = [];
    const room = maxFiles === undefined ? Infinity : Math.max(0, maxFiles - entries.filter((e) => e.status !== "error").length);
    const candidates = multiple ? files : files.slice(0, 1);
    for (const file of candidates) {
      const problem = validateFile(file, accept, maxSize);
      if (problem) rejected.push({ file, reason: problem });
      else if (accepted.length >= room) rejected.push({ file, reason: `${file.name} was not added: at most ${maxFiles} files.` });
      else accepted.push(file);
    }
    const created: DropzoneEntry[] = [
      ...accepted.map((file): DropzoneEntry => ({ id: `f${counter.current++}`, file, status: "ready", progress: 0 })),
      ...rejected.map(({ file, reason }): DropzoneEntry => ({ id: `f${counter.current++}`, file, status: "error", progress: 0, error: reason })),
    ];
    setEntries((list) => (multiple ? [...list, ...created] : created));
    setMessage(
      rejected.length > 0
        ? `${rejected.length} file${rejected.length === 1 ? "" : "s"} rejected.`
        : `${accepted.length} file${accepted.length === 1 ? "" : "s"} added.`,
    );
    if (accepted.length > 0) onFilesAccepted?.(accepted);
    if (rejected.length > 0) onFilesRejected?.(rejected);
    created.filter((entry) => entry.status === "ready").forEach((entry) => void runUpload(entry));
  }

  function onDragEnter(event: DragEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    dragDepth.current += 1;
    setOver(true);
  }
  function onDragOver(event: DragEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }
  function onDragLeave() {
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setOver(false);
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    dragDepth.current = 0;
    setOver(false);
    addFiles(Array.from(event.dataTransfer.files));
  }
  function remove(entry: DropzoneEntry) {
    setEntries((list) => list.filter((e) => e.id !== entry.id));
    setMessage(`${entry.file.name} removed.`);
    onRemove?.(entry.file);
  }

  const hasError = entries.some((entry) => entry.status === "error");
  const defaultHint = [
    accept && accept.length > 0 ? accept.join(", ") : null,
    maxSize !== undefined ? `up to ${formatBytes(maxSize)} each` : null,
    maxFiles !== undefined ? `at most ${maxFiles} files` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div {...rest} className={className}>
      {/* Drop target: the keyboard path is the button below, which opens the file input. */}
      <div
        className={cx("au-dropzone", over && "is-over", hasError && "is-error")}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        data-testid="au-dropzone"
      >
        <span className="au-dropzone__title">{title}</span>
        <span className="au-dropzone__hint">{hint ?? defaultHint}</span>
        <Button variant="secondary" className="au-mt-2" disabled={disabled} onClick={() => inputRef.current?.click()}>
          {buttonLabel}
        </Button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="au-sr-only"
          tabIndex={-1}
          aria-hidden="true"
          multiple={multiple}
          disabled={disabled}
          accept={accept && accept.length > 0 ? accept.join(",") : undefined}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>
      <span className="au-sr-only" role="status" aria-live="polite">
        {message ?? ""}
      </span>
      {entries.length > 0 ? (
        <ul className="au-dropzone__list" aria-label="Files">
          {entries.map((entry) => {
            const external = progress?.[entry.file.name];
            const pct = external ?? entry.progress;
            const showBar = entry.status === "uploading" || (external !== undefined && external < 100 && entry.status !== "error");
            return (
              <li key={entry.id} className="au-file">
                <span className="au-file__name">{entry.file.name}</span>
                <span className="au-file__size">
                  {formatBytes(entry.file.size)}
                  {entry.status === "done" ? " · Uploaded" : ""}
                </span>
                <IconButton
                  icon="cross"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${entry.file.name}`}
                  onClick={() => remove(entry)}
                />
                {showBar ? (
                  <ProgressBar className="au-file__progress" size="sm" active value={pct} aria-label={`Uploading ${entry.file.name}`} />
                ) : null}
                {entry.status === "error" && entry.error ? (
                  <div className="au-field__error au-file__error" role="alert">
                    {entry.error}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
