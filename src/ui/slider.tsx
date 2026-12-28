import "ui-baseline/css/form.css";
import { useId } from "react";
import { Slider as Base } from "@base-ui/react/slider";
import { formatter, type FormatSpec } from "../lib/format.js";
import type { Option } from "../lib/match.js";
import { useValue, type ValueProps } from "../state/index.js";
import { asOptions, Fieldset, useControl, type ControlProps } from "./field.js";

interface SliderBase extends ControlProps {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** How the value reads, as data: { kind: "money", symbol: "S$" }, { kind: "year" }. */
  format?: FormatSpec;
  /** Marks under the track. true marks both ends. */
  scale?: boolean | number[];
  /** Leave the readout off when something else shows the value. */
  output?: boolean;
}
export interface SliderProps extends SliderBase, ValueProps<number> { range?: false }
export interface RangeSliderProps extends SliderBase, ValueProps<number[]> {
  /** Two ends: the value is [from, to]. */
  range: true;
}

/** A number where roughly right is good enough, or, with `range`, a from and a to. */
export function Slider(props: SliderProps | RangeSliderProps) {
  const { min = 0, max = 100, step = 1, format, scale, output = true, disabled, name, label } = props;
  const [value, set] = useValue<number | number[]>(props as ValueProps<number | number[]>, props.range ? [min, max] : min);
  const c = useControl(props);
  const write = formatter(format);
  const ends = Array.isArray(value) ? value : [value];
  const marks = scale === true ? [min, max] : scale || [];
  const at = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  // room for the longest it can read, so the track doesn't change length while you drag
  const widest = Math.max(write(min).length, write(max).length) + (props.range ? 0 : 1);
  return c.frame(
    <Base.Root id={c.id} {...c.root("ub-slider")} data-range={props.range ? "" : undefined} value={value} onValueChange={(v) => set(Array.isArray(v) ? [...v] : (v as number))} min={min} max={max} step={step} largeStep={step * 10} disabled={disabled} name={name} style={{ "--slider-value-width": `${props.range ? widest * 2 + 3 : widest}ch` } as React.CSSProperties}>
      <Base.Control className="ub-slider-control">
        <Base.Track className="ub-slider-track">
          <Base.Indicator className="ub-slider-fill" />
          {ends.map((_, i) => (
            <Base.Thumb key={i} index={i} className="ub-slider-thumb" aria-describedby={c.describedBy}
              getAriaLabel={() => (props.range ? `${label}, ${i ? "to" : "from"}` : label)} getAriaValueText={(_f, v) => write(v)} />
          ))}
        </Base.Track>
      </Base.Control>
      {output && <output className="ub-slider-value">{ends.map(write).join(" – ")}</output>}
      {marks.length > 0 && (
        <div className="ub-slider-scale" aria-hidden="true">
          {marks.map((m) => <span key={m} data-edge={m === min ? "start" : m === max ? "end" : undefined} style={{ "--at": at(m) } as React.CSSProperties}>{write(m)}</span>)}
        </div>
      )}
    </Base.Root>, true,
  );
}

export interface StepOption extends Option { /** A character in the stop: "😀", "3". */ glyph?: string }
export interface StepSliderProps extends ControlProps, ValueProps<string> {
  label: string;
  /** Three to seven, in order. */
  options: Array<StepOption | string>;
  /** "ends" writes only the first and last label under the line, for glyphs that speak for themselves. */
  labels?: "all" | "ends";
}
/** A place on an ordered scale: much worse to much better, or a row of faces. Starts with nothing chosen. */
export function StepSlider(props: StepSliderProps) {
  const { label, labelHidden, hint, error, size, disabled, name, className, id, labels = "all" } = props;
  const options = asOptions<StepOption>(props.options);
  const own = useId();
  const [value, set] = useValue(props, "");
  const hidden = (i: number) => labels === "ends" && i > 0 && i < options.length - 1;
  return (
    <Fieldset id={id} label={label} labelHidden={labelHidden} hint={hint} error={error} size={size === "md" ? undefined : size} disabled={disabled} className={className}>
      <div className="ub-step-slider" data-labels={labels} data-glyphs={options.some((o) => o.glyph) ? "" : undefined} style={{ "--stops": options.length } as React.CSSProperties}>
        {options.map((o, i) => (
          <label key={o.value} title={hidden(i) ? o.label : undefined}>
            <input type="radio" name={name ?? own} value={o.value} disabled={o.disabled} checked={value === o.value} onChange={() => set(o.value)} />
            <span className="ub-stop" aria-hidden="true">{o.glyph}</span>
            <span className={hidden(i) ? "ub-sr-only" : "ub-stop-label"}>{o.label}</span>
          </label>
        ))}
      </div>
    </Fieldset>
  );
}
