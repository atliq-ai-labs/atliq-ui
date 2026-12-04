import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { cx } from "../utils";

export type ToastKind = "info" | "error";

export interface ToastOptions {
  title?: ReactNode;
  message: ReactNode;
  /** "error" toasts are inverse, use role="alert" and never auto-dismiss. */
  kind?: ToastKind;
  /** Adds an Undo link that calls this. Use for reversible actions. */
  undo?: () => void;
  /** Auto-dismiss delay in ms (default 6000). 0 keeps it until dismissed. Ignored for errors. */
  duration?: number;
}

interface ToastEntry extends ToastOptions {
  id: number;
}

export interface ToastApi {
  toast: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/** Shows toasts from anywhere below the provider. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside <ToastProvider>.");
  return api;
}

export const DEFAULT_TOAST_DURATION = 6000;
const MAX_TOASTS = 5;

export interface ToastProviderProps {
  children: ReactNode;
  /** Label of the notification region (default "Notifications"). */
  label?: string;
}

/**
 * Provides `useToast()` and renders the bottom-left stack. The region is `aria-live="polite"`;
 * errors use `role="alert"`. Toasts auto-dismiss after 6 s, pausing while hovered or focused.
 */
export function ToastProvider({ children, label = "Notifications" }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const dismissAll = useCallback(() => setToasts([]), []);
  const toast = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-(MAX_TOASTS - 1)), { ...options, id }]);
    return id;
  }, []);
  const api = useMemo<ToastApi>(() => ({ toast, dismiss, dismissAll }), [toast, dismiss, dismissAll]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="au-toasts" role="region" aria-label={label} aria-live="polite">
        {toasts.map((entry) => (
          <ToastItem key={entry.id} entry={entry} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ entry, onDismiss }: { entry: ToastEntry; onDismiss: (id: number) => void }) {
  const isError = entry.kind === "error";
  const duration = isError ? 0 : (entry.duration ?? DEFAULT_TOAST_DURATION);
  const remaining = useRef(duration);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = entry.id;

  const start = useCallback(() => {
    if (duration <= 0 || remaining.current <= 0 || timer.current) return;
    startedAt.current = Date.now();
    timer.current = setTimeout(() => onDismiss(id), remaining.current);
  }, [duration, id, onDismiss]);
  const pause = useCallback(() => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
  }, []);

  useEffect(() => {
    start();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [start]);

  const style = { "--au-toast-ms": `${duration}ms` } as CSSProperties;
  return (
    // The toast pauses its timer while the pointer or focus is inside; it is not itself interactive.
    <div
      role={isError ? "alert" : "status"}
      className={cx("au-toast", isError && "au-toast--error")}
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
    >
      <div className="au-toast__body">
        {entry.title ? <span className="au-toast__title">{entry.title}</span> : null}
        <span className="au-toast__msg">{entry.message}</span>
      </div>
      <div className="au-toast__actions">
        {entry.undo && !isError ? (
          <button
            type="button"
            className="au-toast__action"
            onClick={() => {
              entry.undo?.();
              onDismiss(id);
            }}
          >
            Undo
          </button>
        ) : null}
        <button type="button" className="au-toast__close" aria-label="Dismiss" onClick={() => onDismiss(id)} />
      </div>
      {duration > 0 ? <span className="au-toast__timer" style={style} aria-hidden="true" /> : null}
    </div>
  );
}
