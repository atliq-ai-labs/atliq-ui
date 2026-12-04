import { useId, useRef, useState } from "react";
import type { MouseEvent, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { cx } from "../utils";
import { useOverlay } from "../overlay";
import { Button, IconButton } from "./Button";
import { Input } from "./Controls";
import { FormField } from "./FormField";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Required: it names the dialog (`aria-labelledby`). */
  title: ReactNode;
  eyebrow?: ReactNode;
  /** Short text under the title, wired to `aria-describedby`. */
  description?: ReactNode;
  children?: ReactNode;
  /** The action row; the primary action goes bottom-right. */
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Use "alertdialog" for confirmations of destructive actions. */
  role?: "dialog" | "alertdialog";
  /** The element to focus first (default: the first field, then a footer button). */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Close when the scrim is pressed (default true). */
  closeOnScrim?: boolean;
  hideClose?: boolean;
  className?: string;
}

const DIALOG_SIZE: Record<"sm" | "md" | "lg", string | false> = {
  sm: "au-modal__dialog--sm",
  md: false,
  lg: "au-modal__dialog--lg",
};

/**
 * A modal dialog: scrim, labelled panel, focus trap, Escape to close, focus restored to the trigger,
 * page scroll locked while open.
 */
export function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  footer,
  size = "md",
  role = "dialog",
  initialFocusRef,
  closeOnScrim = true,
  hideClose,
  className,
}: DialogProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlay({ open, onClose, containerRef: panelRef, initialFocusRef });

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="au-modal"
      role="presentation"
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        if (closeOnScrim && event.target === event.currentTarget) {
          // Keep focus where it is, so closing can hand it back to the trigger.
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cx("au-modal__dialog", DIALOG_SIZE[size], className)}
      >
        <div className="au-modal__header">
          <div className="au-modal__titles">
            {eyebrow ? <span className="au-modal__eyebrow">{eyebrow}</span> : null}
            <h2 className="au-modal__title" id={titleId}>
              {title}
            </h2>
          </div>
          {hideClose ? null : (
            <IconButton icon="cross" variant="ghost" size="sm" aria-label="Close" className="au-modal__close" onClick={onClose} />
          )}
        </div>
        <div className="au-modal__body">
          {description ? (
            <p id={descId} className="au-text-sm">
              {description}
            </p>
          ) : null}
          {children}
        </div>
        {footer ? <div className="au-modal__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  /** Name what will happen, e.g. "This removes the agent, its 14 versions and its run history." */
  description?: ReactNode;
  /** Label of the confirm button; name the action, e.g. "Delete agent". */
  confirmLabel?: string;
  cancelLabel?: string;
  /**
   * Require typing this name before the confirm button is enabled (use for destructive actions).
   * Without it a single click on the confirm button confirms.
   */
  confirmName?: string;
  /** Style the confirm button as a danger action (default true). */
  destructive?: boolean;
  loading?: boolean;
  children?: ReactNode;
}

/** An alertdialog that confirms an action. Focus starts on Cancel (or on the name field). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmName,
  destructive = true,
  loading,
  children,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = useState("");
  const matches = confirmName === undefined || typed.trim() === confirmName;

  function close() {
    setTyped("");
    onClose();
  }
  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      description={description}
      size="sm"
      role="alertdialog"
      initialFocusRef={confirmName ? undefined : cancelRef}
      footer={
        <>
          <Button ref={cancelRef} variant="ghost" onClick={close}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            disabled={!matches}
            loading={loading}
            onClick={() => {
              onConfirm();
              close();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {confirmName !== undefined ? (
        <div className="au-mt-4">
          <FormField label={`Type ${confirmName} to confirm`}>
            <Input value={typed} autoComplete="off" spellCheck={false} onChange={(event) => setTyped(event.target.value)} />
          </FormField>
        </div>
      ) : null}
      {children}
    </Dialog>
  );
}

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Which edge it slides from (default end). */
  side?: "end" | "start";
  size?: "md" | "lg";
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeOnScrim?: boolean;
  className?: string;
}

/** A panel that slides in from the edge. Same trap, Escape and focus restoration as Dialog. */
export function Drawer({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  side = "end",
  size = "md",
  initialFocusRef,
  closeOnScrim = true,
  className,
}: DrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  useOverlay({ open, onClose, containerRef: panelRef, initialFocusRef });

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className={cx("au-drawer", side === "start" && "au-drawer--start")}
      role="presentation"
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        if (closeOnScrim && event.target === event.currentTarget) {
          // Keep focus where it is, so closing can hand it back to the trigger.
          event.preventDefault();
          onClose();
        }
      }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx("au-drawer__panel", size === "lg" && "au-drawer__panel--lg", className)}
      >
        <div className="au-drawer__header">
          <div className="au-drawer__titles">
            {eyebrow ? <span className="au-eyebrow">{eyebrow}</span> : null}
            <h2 className="au-drawer__title" id={titleId}>
              {title}
            </h2>
          </div>
          <IconButton icon="cross" variant="ghost" size="sm" aria-label="Close" className="au-drawer__close" onClick={onClose} />
        </div>
        <div className="au-drawer__body">{children}</div>
        {footer ? <div className="au-drawer__footer">{footer}</div> : null}
      </aside>
    </div>,
    document.body,
  );
}
