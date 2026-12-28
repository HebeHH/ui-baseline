import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/scroll.css";
import { Fragment, useRef, useState, type SelectHTMLAttributes } from "react";
import { Select as Base } from "@base-ui/react/select";
import { series } from "../lib/chart-theme.js";
import type { Option } from "../lib/match.js";
import { useValue, type ValueProps } from "../state/index.js";
import { asOptions, densityOf, grouped, useControl, type ControlProps } from "./field.js";
import { Icon, type IconName } from "./icon.js";

interface Shared extends ControlProps, ValueProps<string> {
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** Puts the label inside the box, before the value: "Sort by  Largest first". Good in toolbars. */
  inline?: boolean;
}
export interface NativeSelectProps extends Shared, Omit<SelectHTMLAttributes<HTMLSelectElement>, keyof ControlProps | keyof ValueProps<string> | "children"> {
  options: Array<Option | string>;
}

/** The browser's own select, in our box. The default choice: it works without JavaScript and opens the phone's own picker. */
export function NativeSelect(props: NativeSelectProps) {
  const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label, labelHidden, hint: _h, error: _e, size: _s, className: _c, options: given, placeholder, inline, onChange, ...rest } = props;
  const options = asOptions(given);
  const [value, set] = useValue(props, placeholder ? "" : options[0]?.value ?? "");
  const c = useControl({ ...props, labelHidden: labelHidden || inline });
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

export interface SelectOption extends Option {
  /** A second, quieter line: what choosing it means. */
  description?: string;
  icon?: IconName;
  /** A chart series number, to show that series' colour. */
  swatch?: number;
}
export interface SelectProps extends Shared {
  options: Array<SelectOption | string>;
}

const Mark = ({ option }: { option?: SelectOption }) =>
  option?.icon ? <Icon name={option.icon} /> : option?.swatch !== undefined ? <span className="ub-swatch" style={{ "--swatch": series(option.swatch), background: series(option.swatch) } as React.CSSProperties} /> : null;

/** A select whose options carry more than a word: a second line, an icon, a colour, a figure. Otherwise use NativeSelect. */
export function Select(props: SelectProps) {
  const { placeholder = "Choose…", inline, label, disabled, name } = props;
  const options = asOptions<SelectOption>(props.options);
  const [value, set] = useValue(props, "");
  const c = useControl({ ...props, labelHidden: props.labelHidden || inline });
  const trigger = useRef<HTMLButtonElement>(null);
  const [density, setDensity] = useState<string>();
  const now = options.find((o) => o.value === value);
  return c.frame(
    <Base.Root value={value || null} onValueChange={(v) => set(v ?? "")} onOpenChange={() => setDensity(densityOf(trigger.current))} items={options} disabled={disabled} name={name} modal={false}>
      <Base.Trigger ref={trigger} id={c.id} {...c.aria} {...c.root("ub-select-trigger")}>
        {inline && <span className="ub-select-inline" aria-hidden="true">{label}</span>}
        <span className="ub-select-value"><Mark option={now} /><Base.Value placeholder={placeholder} /></span>
        <Base.Icon className="ub-select-icon"><Icon name="chevron-down" /></Base.Icon>
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner className="ub-drop-layer" data-density={density} align="start" sideOffset={4} collisionPadding={8} alignItemWithTrigger={false}>
          <Base.Popup className="ub-drop" data-fit="">
            <Base.List className="ub-list ub-scroll-cue">
              {grouped(options).map((g, i) => (
                <Base.Group key={i} className="ub-list-group">
                  {g.group && <Base.GroupLabel className="ub-list-head">{g.group}</Base.GroupLabel>}
                  {g.options.map((o) => (
                    <Base.Item key={o.value} value={o.value} label={o.label} disabled={o.disabled} className="ub-option">
                      <Mark option={o} />
                      <span className="ub-option-text"><Base.ItemText>{o.label}</Base.ItemText>{o.description && <span className="ub-option-desc">{o.description}</span>}</span>
                      {o.hint && <span className="ub-option-hint">{o.hint}</span>}
                      <Icon name="check" className="ub-option-tick" />
                    </Base.Item>
                  ))}
                </Base.Group>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>,
  );
}
