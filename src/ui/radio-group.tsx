import "ui-baseline/css/form.css";
import { useId } from "react";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { asOptions, Fieldset, useFormValue, type ControlProps } from "./field.js";

export interface RadioGroupProps extends ControlProps, ValueProps<string> {
  label: string;
  options: Array<Option | string>;
  layout?: "list" | "row" | "columns";
}
/** One from a few, where the differences need reading. For two to four short words, ToggleGroup takes less room. */
export function RadioGroup(props: RadioGroupProps) {
  const { label, labelHidden, hint, error, size, disabled, name, className, layout } = props;
  const own = useId(), id = props.id ?? own;
  const [value, set] = useFormValue(id, props, "");
  return (
    <Fieldset id={id} label={label} labelHidden={labelHidden} hint={hint} error={error} size={size === "md" ? undefined : size} disabled={disabled} className={className}>
      <div className="ub-check-list" data-row={layout === "row" ? "" : undefined} style={layout === "columns" ? ({ "--check-min": "calc(var(--space-16) * 2.5)" } as React.CSSProperties) : undefined}>
        {asOptions(props.options).map((o) => (
          <label key={o.value} className="ub-check">
            <input type="radio" name={name ?? own} value={o.value} disabled={o.disabled} checked={value === o.value} onChange={() => set(o.value)} />
            <span className="ub-check-text">{o.label}{o.hint && <span className="ub-check-hint">{o.hint}</span>}</span>
          </label>
        ))}
      </div>
    </Fieldset>
  );
}
