import "ui-baseline/css/form.css";
import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { asOptions, useControl, useFormValue, useTyped, type ControlProps } from "./field.js";
import { Icon } from "./icon.js";

type Taken = keyof ControlProps | keyof ValueProps<string> | "prefix" | "children";
export interface InputProps extends ControlProps, ValueProps<string>, Omit<InputHTMLAttributes<HTMLInputElement>, Taken> {
  /** Figures: the data face, with digits that line up. */
  numeric?: boolean;
}

/** One line of text. Any native type works: email, tel, url, password. */
export function Input(props: InputProps) {
  const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label: _l, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, numeric, onChange, ...rest } = props;
  const c = useControl(props);
  const [value, set] = useFormValue(c.id, props, "");
  useTyped(c.id, set);
  return c.frame(<input type="text" {...rest} {...c.aria} {...c.root("ub-input")} id={c.id} data-numeric={numeric ? "" : undefined} value={value} onChange={(e) => { onChange?.(e); set(e.target.value); }} />);
}

export interface TextareaProps extends ControlProps, ValueProps<string>, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, Taken> {}
export function Textarea(props: TextareaProps) {
  const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label: _l, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, onChange, ...rest } = props;
  const c = useControl(props);
  const [value, set] = useFormValue(c.id, props, "");
  useTyped(c.id, set);
  return c.frame(<textarea {...rest} {...c.aria} {...c.root("ub-textarea")} id={c.id} value={value} onChange={(e) => { onChange?.(e); set(e.target.value); }} />);
}

/** Filters something as you type. To jump to one result instead, use Combobox. */
export function SearchInput(props: InputProps) {
  const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, numeric: _n, onChange, onKeyDown, placeholder, ...rest } = props;
  const c = useControl(props);
  const [value, set] = useFormValue(c.id, props, "");
  useTyped(c.id, set);
  return c.frame(
    <span {...c.root("ub-search")}>
      <Icon name="search" />
      <input type="search" autoComplete="off" spellCheck={false} {...rest} {...c.aria} id={c.id} className="ub-input" placeholder={placeholder ?? (label ? `${label}…` : "Search…")} value={value}
        onChange={(e) => { onChange?.(e); set(e.target.value); }}
        onKeyDown={(e) => { onKeyDown?.(e); if (e.key === "Escape" && value) { e.stopPropagation(); e.preventDefault(); set(""); } }} />
      {value && !props.disabled && (
        <button type="button" className="ub-clear" aria-label="Clear search" onClick={(e) => { set(""); (e.currentTarget.parentElement?.querySelector("input"))?.focus(); }}><Icon name="close" /></button>
      )}
    </span>,
  );
}

export interface GroupOption extends Option {
  /** Shown in the closed box, when the full label is too long for it: "+64" for "New Zealand +64". */
  short?: string;
}
export interface GroupSelect extends ValueProps<string> {
  /** Read aloud; the box has no room for it. */
  label: string;
  options: Array<GroupOption | string>;
  name?: string;
}
export interface InputGroupProps extends InputProps {
  /** Text before the input: "S$", "https://". */
  prefix?: string;
  /** Text after it: "%", "per year". */
  suffix?: string;
  /** A small select before the input: a country code, a currency. It has its own value or bind. */
  select?: GroupSelect;
  /** The same, after the input: a unit. */
  selectEnd?: GroupSelect;
  /** Compose it yourself instead: Input, NativeSelect, Button and .ub-input-addon all fit. */
  children?: ReactNode;
}

function SlotSelect(props: GroupSelect & { disabled?: boolean }) {
  const id = useId();
  const options = asOptions<GroupOption>(props.options);
  const [value, set] = useFormValue(id, props, options[0]?.value ?? "");
  const now = options.find((o) => o.value === value) ?? options[0];
  return (
    <span className="ub-select">
      <span className="ub-select-short" aria-hidden="true">{now?.short ?? now?.label}</span>
      <select id={id} aria-label={props.label} name={props.name} disabled={props.disabled} value={now?.value ?? ""} onChange={(e) => set(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
      <Icon name="chevron-down" />
    </span>
  );
}

/** An input joined to a unit, a currency or a select, so the pair reads as one control. */
export function InputGroup(props: InputGroupProps) {
  const { prefix, suffix, select, selectEnd, children, value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label: _l, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, numeric, onChange, ...rest } = props;
  const c = useControl(props);
  const [value, set] = useFormValue(c.id, props, "");
  useTyped(c.id, set);
  const root = c.root("ub-input-group");
  if (children) return c.frame(<div {...root}>{children}</div>);
  return c.frame(
    <div {...root} data-disabled={props.disabled ? "" : undefined}>
      {select && <SlotSelect {...select} disabled={props.disabled} />}
      {prefix && <span className="ub-input-addon">{prefix}</span>}
      <input type="text" {...rest} {...c.aria} id={c.id} className="ub-input" data-numeric={numeric ? "" : undefined} value={value} onChange={(e) => { onChange?.(e); set(e.target.value); }} />
      {suffix && <span className="ub-input-addon">{suffix}</span>}
      {selectEnd && <SlotSelect {...selectEnd} disabled={props.disabled} />}
    </div>,
  );
}
