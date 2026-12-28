import "ui-baseline/css/form.css";
import { cx } from "../lib/cx.js";
import type { ValueProps } from "../state/index.js";
import { useControl, useFormValue, type ControlProps } from "./field.js";

export interface SwitchProps extends Omit<ControlProps, "error" | "size">, ValueProps<boolean> {
  label: string;
  /** Label first and the switch at the far end, for a list of settings. */
  end?: boolean;
}
/** A setting that applies the moment you flip it. In a form with a Submit button, use Checkbox. */
export function Switch(props: SwitchProps) {
  const { label, labelHidden, hint, end, disabled, name, className } = props;
  const c = useControl({ id: props.id });
  const [on, set] = useFormValue(c.id, props, false);
  return (
    <label className={cx("ub-switch", className)} data-end={end ? "" : undefined}>
      <input type="checkbox" role="switch" id={c.id} aria-describedby={c.describedBy} name={name} disabled={disabled} checked={on} onChange={(e) => set(e.target.checked)} />
      <span className={labelHidden ? "ub-sr-only" : "ub-check-text"}>{label}{hint && <span className="ub-check-hint">{hint}</span>}</span>
    </label>
  );
}
