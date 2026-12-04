import { createContext, forwardRef, useContext, useEffect, useId, useRef } from "react";
import type {
  ChangeEvent,
  FieldsetHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cx, mergeRefs, useControllableState } from "../utils";
import { joinIds, useFormFieldContext } from "./FormField";

/** Merges FormField wiring (id, describedby, invalid) with explicit props; explicit props win. */
function useWiring(props: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  "aria-required"?: boolean | "true" | "false";
  invalid?: boolean;
}) {
  const field = useFormFieldContext();
  const invalid = props.invalid ?? (props["aria-invalid"] === true || props["aria-invalid"] === "true" ? true : undefined);
  return {
    id: props.id ?? field?.id,
    "aria-describedby": joinIds(props["aria-describedby"], field?.["aria-describedby"]),
    "aria-invalid": invalid ?? field?.["aria-invalid"],
    "aria-required": props["aria-required"] ?? field?.["aria-required"],
  };
}

/* ---------------------------------------------------------------- Input */

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Mono font, for ids, keys and numbers. */
  mono?: boolean;
  size?: "sm" | "md";
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { mono, size = "md", invalid, className, ...rest },
  ref,
) {
  const wiring = useWiring({ ...rest, invalid });
  return (
    <input
      {...rest}
      {...wiring}
      ref={ref}
      className={cx("au-input", mono && "au-input--mono", size === "sm" && "au-input--sm", className)}
    />
  );
});

/* ------------------------------------------------------------- Textarea */

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Mono font, no wrapping: for code and YAML. */
  code?: boolean;
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { code, invalid, className, ...rest },
  ref,
) {
  const wiring = useWiring({ ...rest, invalid });
  return <textarea {...rest} {...wiring} ref={ref} className={cx("au-textarea", code && "au-textarea--code", className)} />;
});

/* --------------------------------------------------------------- Select */

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  size?: "sm" | "md";
  invalid?: boolean;
}

/** A native select with the drawn chevron. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { size = "md", invalid, className, children, ...rest },
  ref,
) {
  const wiring = useWiring({ ...rest, invalid });
  return (
    <select {...rest} {...wiring} ref={ref} className={cx("au-select", size === "sm" && "au-select--sm", className)}>
      {children}
    </select>
  );
});

/* ------------------------------------------------------------- Checkbox */

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: ReactNode;
  description?: ReactNode;
  indeterminate?: boolean;
  invalid?: boolean;
}

/** Square checkbox with a drawn check. Without `label` it renders the bare input (give it an aria-label). */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, indeterminate = false, invalid, className, ...rest },
  ref,
) {
  const inner = useRef<HTMLInputElement>(null);
  const wiring = useWiring({ ...rest, invalid });
  useEffect(() => {
    if (inner.current) inner.current.indeterminate = indeterminate;
  }, [indeterminate]);
  const input = (
    <input
      {...rest}
      {...wiring}
      ref={mergeRefs(ref, inner)}
      type="checkbox"
      className={cx("au-check__input", label === undefined && className)}
    />
  );
  if (label === undefined) return input;
  return (
    <label className={cx("au-check", className)}>
      {input}
      <span className="au-check__label">
        {label}
        {description ? <span className="au-check__desc">{description}</span> : null}
      </span>
    </label>
  );
});

/* ----------------------------------------------------------- Radio group */

interface RadioGroupContextValue {
  name: string;
  value: string | undefined;
  disabled?: boolean;
  onChange: (value: string) => void;
}
const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "defaultValue"> {
  legend?: ReactNode;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** A fieldset with role="radiogroup"; native radios give arrow-key movement. */
export function RadioGroup({
  legend,
  name,
  value,
  defaultValue,
  onValueChange,
  disabled,
  className,
  children,
  ...rest
}: RadioGroupProps) {
  const generated = useId();
  const [current, setCurrent] = useControllableState<string | undefined>(value, defaultValue, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  return (
    <RadioGroupContext.Provider
      value={{ name: name ?? `au-radio-${generated}`, value: current, disabled, onChange: (v) => setCurrent(v) }}
    >
      <fieldset {...rest} role="radiogroup" disabled={disabled} className={cx("au-fieldset", className)}>
        {legend ? <legend>{legend}</legend> : null}
        {children}
      </fieldset>
    </RadioGroupContext.Provider>
  );
}

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: ReactNode;
  value: string;
}

/** Circular radio with a centre dot. Inside a RadioGroup it reads name and selection from the group. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, value, className, onChange, ...rest },
  ref,
) {
  const group = useContext(RadioGroupContext);
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    group?.onChange(value);
    onChange?.(event);
  }
  const input = (
    <input
      {...rest}
      ref={ref}
      type="radio"
      value={value}
      name={rest.name ?? group?.name}
      checked={group ? group.value === value : rest.checked}
      disabled={rest.disabled ?? group?.disabled}
      onChange={handleChange}
      className={cx("au-radio__input", label === undefined && className)}
    />
  );
  if (label === undefined) return input;
  return (
    <label className={cx("au-radio", className)}>
      {input}
      <span className="au-radio__label">{label}</span>
    </label>
  );
});

/* --------------------------------------------------------------- Switch */

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "role"> {
  label?: ReactNode;
  /** Show on/off text next to the label. */
  showState?: boolean;
}

/** A square track with a sliding block. A native checkbox with role="switch". */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, showState, className, checked, defaultChecked, onChange, ...rest },
  ref,
) {
  const [on, setOn] = useControllableState<boolean>(checked, defaultChecked ?? false);
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setOn(event.target.checked);
    onChange?.(event);
  }
  return (
    <label className={cx("au-switch", className)}>
      <input {...rest} ref={ref} type="checkbox" role="switch" checked={on} onChange={handleChange} className="au-switch__input" />
      {label !== undefined ? <span className="au-switch__label">{label}</span> : null}
      {showState ? <span className="au-switch__state">{on ? "ON" : "OFF"}</span> : null}
    </label>
  );
});
