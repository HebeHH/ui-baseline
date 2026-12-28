import "ui-baseline/css/form.css";
import { NumberField as Base } from "@base-ui/react/number-field";
import type { ValueProps } from "../state/index.js";
import { useControl, useFormValue, type ControlProps } from "./field.js";
import { Icon } from "./icon.js";

export interface NumberFieldProps extends ControlProps, ValueProps<number | null> {
  min?: number;
  max?: number;
  step?: number;
  /** Shift + arrow, Page Up, Page Down. Default ten steps. */
  largeStep?: number;
  prefix?: string;
  suffix?: string;
  /** How it is written once you leave it. Plain data, e.g. { maximumFractionDigits: 1 }. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** The − and + buttons. Turn them off where the number is typed, not nudged. */
  steppers?: boolean;
  placeholder?: string;
  required?: boolean;
}

/** A typed number that can also be nudged: arrows step it, commas are understood, and it is tidied when you leave. */
export function NumberField(props: NumberFieldProps) {
  const { min, max, step = 1, largeStep = step * 10, prefix, suffix, format, locale = "en-NZ", steppers = true, placeholder, required, disabled, name } = props;
  const c = useControl(props);
  const [value, set] = useFormValue<number | null>(c.id, props, null);
  return c.frame(
    <Base.Root {...c.root("ub-number")} id={c.id} value={value} onValueChange={(v) => set(v)} min={min} max={max} step={step} largeStep={largeStep} format={format} locale={locale} disabled={disabled} required={required} name={name}>
      {prefix && <span className="ub-input-addon">{prefix}</span>}
      <Base.Input {...c.aria} placeholder={placeholder} />
      {suffix && <span className="ub-input-addon">{suffix}</span>}
      {steppers && <><Base.Decrement aria-label="Less"><Icon name="minus" /></Base.Decrement><Base.Increment aria-label="More"><Icon name="plus" /></Base.Increment></>}
    </Base.Root>,
  );
}
