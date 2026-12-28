import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { series } from "../lib/chart-theme.js";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { asOptions, Fieldset, useControl, useFormValue, type ControlProps } from "./field.js";

interface BoxProps { checked: boolean; mixed?: boolean; onChange: (on: boolean) => void; label: ReactNode; hint?: string; swatch?: number; className?: string; id?: string; name?: string; value?: string; disabled?: boolean; invalid?: boolean; describedBy?: string; required?: boolean }
function Box({ checked, mixed, onChange, label, hint, swatch, className, invalid, describedBy, ...input }: BoxProps) {
  const ref = useRef<HTMLInputElement>(null);
  // "some of them" has no HTML attribute, only this property
  useEffect(() => { if (ref.current) ref.current.indeterminate = !!mixed; }, [mixed, checked]);
  return (
    <label className={cx("ub-check", className)} data-invalid={invalid ? "" : undefined}>
      <input ref={ref} type="checkbox" {...input} aria-invalid={invalid || undefined} aria-describedby={describedBy} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {swatch !== undefined && <span className="ub-swatch" style={{ background: series(swatch) }} />}
      <span className="ub-check-text">{label}{hint && <span className="ub-check-hint">{hint}</span>}</span>
    </label>
  );
}

export interface CheckboxProps extends Omit<ControlProps, "size" | "labelHidden">, ValueProps<boolean> {
  label: string;
  /** Neither on nor off: some of what it stands for is on. */
  indeterminate?: boolean;
  required?: boolean;
}
/** One yes or no, sent with a form. For a setting that applies at once, use Switch. */
export function Checkbox(props: CheckboxProps) {
  const c = useControl({ ...props, label: undefined, hint: undefined });
  const [on, set] = useFormValue(c.id, props, false);
  return c.frame(<Box id={c.id} label={props.label} hint={props.hint} checked={on} mixed={props.indeterminate} onChange={set} name={props.name} disabled={props.disabled} required={props.required} invalid={!!props.error} describedBy={c.describedBy} className={props.error ? undefined : props.className} />);
}

export interface CheckOption extends Option { /** A chart series number, to show its colour. */ swatch?: number }
export interface CheckboxGroupProps extends ControlProps, ValueProps<string[]> {
  label: string;
  options: Array<CheckOption | string>;
  /** "row" runs them along one line; "columns" fills columns; default is a list. */
  layout?: "list" | "row" | "columns";
  /** Adds a first box that turns them all on or off, with this label. */
  all?: string;
}
const NONE: string[] = [];
/** Several from a short list, all in view. Above about eight, use MultiSelect. Values are in the order they were ticked. */
export function CheckboxGroup(props: CheckboxGroupProps) {
  const { label, labelHidden, hint, error, size, disabled, name, className, layout, all } = props;
  const own = useId(), id = props.id ?? own;
  const options = asOptions<CheckOption>(props.options);
  const [value, set] = useFormValue(id, props, NONE);
  const open = options.filter((o) => !o.disabled), every = open.every((o) => value.includes(o.value)), some = open.some((o) => value.includes(o.value));
  return (
    <Fieldset id={id} label={label} labelHidden={labelHidden} hint={hint} error={error} size={size === "md" ? undefined : size} disabled={disabled} className={className}>
      <div className="ub-check-list" data-row={layout === "row" ? "" : undefined} style={layout === "columns" ? ({ "--check-min": "calc(var(--space-16) * 2.5)" } as React.CSSProperties) : undefined}>
        {all && <Box className="ub-check-all" label={all} checked={every} mixed={some && !every} onChange={(on) => set(on ? [...value, ...open.map((o) => o.value).filter((v) => !value.includes(v))] : value.filter((v) => !open.some((o) => o.value === v)))} />}
        {options.map((o) => <Box key={o.value} name={name} value={o.value} label={o.label} hint={o.hint} swatch={o.swatch} disabled={o.disabled} checked={value.includes(o.value)} onChange={(on) => set(on ? [...value, o.value] : value.filter((v) => v !== o.value))} />)}
      </div>
    </Fieldset>
  );
}
