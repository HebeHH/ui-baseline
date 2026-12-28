import "ui-baseline/css/form.css";
import { Fragment, type SelectHTMLAttributes } from "react";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { asOptions, grouped, useControl, useFormValue, type ControlProps } from "./field.js";
import { Icon } from "./icon.js";

/** What both selects take. */
export interface SelectShared extends ControlProps, ValueProps<string> {
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** Puts the label inside the box, before the value: "Sort by  Largest first". Good in toolbars. */
  inline?: boolean;
}
export interface NativeSelectProps extends SelectShared, Omit<SelectHTMLAttributes<HTMLSelectElement>, keyof ControlProps | keyof ValueProps<string> | "children"> {
  options: Array<Option | string>;
}

/** The browser's own select, in our box. The default choice: it works without JavaScript and opens the phone's own picker. */
export function NativeSelect(props: NativeSelectProps) {
  const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label, labelHidden, hint: _h, error: _e, size: _s, className: _c, options: given, placeholder, inline, onChange, ...rest } = props;
  const options = asOptions(given);
  const c = useControl({ ...props, labelHidden: labelHidden || inline });
  const [value, set] = useFormValue(c.id, props, placeholder ? "" : options[0]?.value ?? "");
  return c.frame(
    <span {...c.root("ub-select")}>
      {inline && <span className="ub-select-inline" aria-hidden="true">{label}</span>}
      <select {...rest} {...c.aria} id={c.id} value={value} onChange={(e) => { onChange?.(e); set(e.target.value); }}>
        {placeholder && <option value="">{placeholder}</option>}
        {grouped(options).map((g, i) => {
          const items = g.options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}{o.hint ? ` (${o.hint})` : ""}</option>);
          return g.group ? <optgroup key={i} label={g.group}>{items}</optgroup> : <Fragment key={i}>{items}</Fragment>;
        })}
      </select>
      <Icon name="chevron-down" />
    </span>,
  );
}
