import { createContext, useContext, useId } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";

/** Props a control needs to be wired to its label, help text and error. */
export interface FormFieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
}

interface FormFieldContextValue {
  controlProps: FormFieldControlProps;
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null);

/** Inside a FormField, Input/Textarea/Select/Checkbox read their id and ARIA wiring from here. */
export function useFormFieldContext(): FormFieldControlProps | null {
  return useContext(FormFieldContext)?.controlProps ?? null;
}

/** Joins describedby ids, ignoring empties. */
export function joinIds(...ids: Array<string | undefined | false>): string | undefined {
  const joined = ids.filter(Boolean).join(" ");
  return joined || undefined;
}

export interface UseFormFieldResult {
  id: string;
  helpId: string;
  errorId: string;
  /** Spread onto a custom control. */
  getControlProps: (options?: { hasHelp?: boolean; error?: boolean; required?: boolean }) => FormFieldControlProps;
}

/** Id helper for building your own field markup. */
export function useFormField(idProp?: string): UseFormFieldResult {
  const generated = useId();
  const id = idProp ?? `au-field-${generated}`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  return {
    id,
    helpId,
    errorId,
    getControlProps: ({ hasHelp, error, required } = {}) => ({
      id,
      "aria-describedby": joinIds(hasHelp && helpId, error && errorId),
      "aria-invalid": error ? true : undefined,
      "aria-required": required ? true : undefined,
    }),
  };
}

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  label: ReactNode;
  help?: ReactNode;
  /** An error message. Rendered as an inverse block starting with `!`; the control gets aria-invalid. */
  error?: ReactNode;
  required?: boolean;
  /** Visually hide the label (it stays available to screen readers). */
  hideLabel?: boolean;
  /** Use a specific control id instead of a generated one. */
  controlId?: string;
  /** Either controls that read the wiring from context, or a render function receiving the props. */
  children: ReactNode | ((props: FormFieldControlProps) => ReactNode);
}

/** Label above, help below, error as an inverse block. Wires htmlFor, aria-describedby and aria-invalid. */
export function FormField({
  label,
  help,
  error,
  required,
  hideLabel,
  controlId,
  className,
  children,
  ...rest
}: FormFieldProps) {
  const field = useFormField(controlId);
  const hasError = Boolean(error);
  const controlProps = field.getControlProps({ hasHelp: Boolean(help), error: hasError, required });
  return (
    <FormFieldContext.Provider value={{ controlProps }}>
      <div {...rest} className={cx("au-field", className)}>
        <label className={cx("au-field__label", hideLabel && "au-sr-only")} htmlFor={field.id}>
          {label}
          {required ? <span className="au-field__req">Required</span> : null}
        </label>
        {typeof children === "function" ? children(controlProps) : children}
        {help ? (
          <span className="au-field__help" id={field.helpId}>
            {help}
          </span>
        ) : null}
        {hasError ? (
          <div className="au-field__error" id={field.errorId} role="alert">
            {error}
          </div>
        ) : null}
      </div>
    </FormFieldContext.Provider>
  );
}
