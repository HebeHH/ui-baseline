import "ui-baseline/css/form.css";
import { useId, useLayoutEffect, useRef, type MouseEvent } from "react";
import { Slider as Base } from "@base-ui/react/slider";
import { formatter, type FormatSpec } from "../lib/format.js";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { asOptions, Fieldset, useControl, useFormValue, type ControlProps } from "./field.js";

interface SliderBase extends ControlProps {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** How the value reads, as data: { kind: "money", symbol: "S$" }, { kind: "year" }. */
  format?: FormatSpec;
  /** Marks under the track. true marks both ends. Those with no room for their words are left out. */
  scale?: boolean | number[];
  /** Leave the readout off when something else shows the value. */
  output?: boolean;
  /** Label, readout and track on one line, for toolbars. The readout is beside its own label, not the next control's. */
  inline?: boolean;
}
export interface SliderProps extends SliderBase, ValueProps<number> { range?: false }
export interface RangeSliderProps extends SliderBase, ValueProps<number[]> {
  /** Two ends: the value is [from, to]. */
  range: true;
}

/** Drops the words under the track that would run into each other. Both ends always stay. */
function useRoomyScale(key: string) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const thin = () => {
      const words = [...el.children] as HTMLElement[], at = words.map((w) => w.getBoundingClientRect());
      const last = at.length - 1, gap = parseFloat(getComputedStyle(el).fontSize) / 2 || 0;
      let clear = -Infinity;
      words.forEach((w, i) => {
        const fits = i === 0 || i === last || (at[i]!.left >= clear + gap && at[i]!.right + gap <= at[last]!.left);
        w.toggleAttribute("data-crowded", !fits);
        if (fits) clear = at[i]!.right;
      });
    };
    thin();
    void document.fonts?.ready.then(thin);
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(thin);
    watch.observe(el);
    return () => watch.disconnect();
  }, [key]);
  return row;
}

/** A number where roughly right is good enough, or, with `range`, a from and a to. */
export function Slider(props: SliderProps | RangeSliderProps) {
  const { min = 0, max = 100, step = 1, format, scale, output = true, disabled, name, label, labelHidden, inline } = props;
  // it draws its own label, on one row with the readout, so the track keeps the full width
  const c = useControl({ ...props, labelHidden: true });
  const [value, set] = useFormValue<number | number[]>(c.id, props as ValueProps<number | number[]>, props.range ? [min, max] : min);
  const write = formatter(format);
  const ends = Array.isArray(value) ? value : [value];
  const marks = scale === true ? [min, max] : scale || [];
  const row = useRoomyScale(marks.map(write).join());
  const at = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  const oneLine = inline || labelHidden;
  // on one line it keeps room for the longest it can read, so the track doesn't change length while you drag
  const widest = Math.max(write(min).length, write(max).length) + (props.range ? 0 : 1);
  const readout = output && <output className="ub-slider-value">{ends.map(write).join(" – ")}</output>;
  const focus = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest(".ub-slider")?.querySelector<HTMLElement>('input[type="range"]')?.focus({ focusVisible: true } as FocusOptions);
  const words = <Base.Label className="ub-slider-label" onClick={focus}>{label}</Base.Label>;
  return c.frame(
    <Base.Root id={c.id} {...c.root("ub-slider")} data-inline={oneLine ? "" : undefined} data-range={props.range ? "" : undefined} value={value} onValueChange={(v) => set(Array.isArray(v) ? [...v] : (v as number))} min={min} max={max} step={step} largeStep={step * 10} disabled={disabled} name={name} style={{ "--slider-value-width": `${props.range ? widest * 2 + 3 : widest}ch` } as React.CSSProperties}>
      {oneLine ? <>{inline && words}{readout}</> : <div className="ub-slider-head">{words}{readout}</div>}
      <Base.Control className="ub-slider-control">
        <Base.Track className="ub-slider-track">
          <Base.Indicator className="ub-slider-fill" />
          {ends.map((_, i) => (
            <Base.Thumb key={i} index={i} className="ub-slider-thumb" aria-describedby={c.describedBy}
              getAriaLabel={() => (props.range ? `${label}, ${i ? "to" : "from"}` : label)} getAriaValueText={(_f, v) => write(v)} />
          ))}
        </Base.Track>
      </Base.Control>
      {marks.length > 0 && (
        <div ref={row} className="ub-slider-scale" aria-hidden="true">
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
  const { label, labelHidden, hint, error, size, disabled, name, className, labels = "all" } = props;
  const options = asOptions<StepOption>(props.options);
  const own = useId(), id = props.id ?? own;
  const [value, set] = useFormValue(id, props, "");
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
