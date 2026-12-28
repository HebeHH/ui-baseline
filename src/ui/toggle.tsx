import "ui-baseline/css/form.css";
import { useId } from "react";
import type { Option } from "../lib/match.js";
import { useValue, type ValueProps } from "../state/index.js";
import { Button, type ButtonProps } from "./button.js";
import { asOptions, useControl, useFormValue, type ControlProps } from "./field.js";
import { Icon, type IconName } from "./icon.js";

export interface ToggleProps extends ValueProps<boolean> {
  label: string;
  icon?: IconName;
  /** Show only the icon; the label is read aloud and shown on hover. */
  iconOnly?: boolean;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
  disabled?: boolean;
  className?: string;
}
/** A button that stays pressed: bold, a grid overlay, "only changes". */
export function Toggle(props: ToggleProps) {
  const { label, icon, iconOnly, size, variant = "default", disabled, className } = props;
  const [on, set] = useValue(props, false);
  return (
    <Button size={size} variant={variant} icon={icon} disabled={disabled} className={className} aria-pressed={on} aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined} {...(iconOnly ? { "data-icon-only": "" } : {})} onClick={() => set(!on)}>
      {iconOnly ? null : label}
    </Button>
  );
}

export interface ToggleOption extends Option { icon?: IconName }
interface GroupProps extends ControlProps {
  label: string;
  options: Array<ToggleOption | string>;
  /** Show icons without words; every option then needs an icon. Its label is read aloud and shown on hover. */
  iconOnly?: boolean;
}
export interface ToggleGroupProps extends GroupProps, ValueProps<string> { multiple?: false }
export interface ToggleGroupMultipleProps extends GroupProps, ValueProps<string[]> { multiple: true }

const NONE: string[] = [];
/** Two to five short choices, joined: one of them (a view switch), or with `multiple` any of them. */
export function ToggleGroup(props: ToggleGroupProps | ToggleGroupMultipleProps) {
  const options = asOptions<ToggleOption>(props.options);
  const group = useId();
  const c = useControl(props);
  const [value, set] = useFormValue<string | string[]>(c.id, props as ValueProps<string | string[]>, props.multiple ? NONE : options[0]?.value ?? "");
  const has = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  const pick = (v: string) => set(Array.isArray(value) ? (value.includes(v) ? value.filter((x) => x !== v) : [...value, v]) : v);
  return c.frame(
    <div {...c.root("ub-segmented")} id={c.id} role={props.multiple ? "group" : "radiogroup"} aria-label={props.label} aria-describedby={c.describedBy}>
      {options.map((o) => (
        <label key={o.value} data-icon-only={props.iconOnly ? "" : undefined} title={props.iconOnly ? o.label : undefined}>
          <input type={props.multiple ? "checkbox" : "radio"} name={props.name ?? group} value={o.value} aria-label={props.iconOnly ? o.label : undefined} disabled={props.disabled || o.disabled} checked={has(o.value)} onChange={() => pick(o.value)} />
          {o.icon && <Icon name={o.icon} />}{props.iconOnly ? null : o.label}
        </label>
      ))}
    </div>, true,
  );
}
