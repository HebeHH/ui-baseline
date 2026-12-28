import "ui-baseline/css/form.css";
import { type FormatSpec } from "../lib/format.js";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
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
export interface SliderProps extends SliderBase, ValueProps<number> {
    range?: false;
}
export interface RangeSliderProps extends SliderBase, ValueProps<number[]> {
    /** Two ends: the value is [from, to]. */
    range: true;
}
/** A number where roughly right is good enough, or, with `range`, a from and a to. */
export declare function Slider(props: SliderProps | RangeSliderProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
export interface StepOption extends Option {
    glyph?: string;
}
export interface StepSliderProps extends ControlProps, ValueProps<string> {
    label: string;
    /** Three to seven, in order. */
    options: Array<StepOption | string>;
    /** "ends" writes only the first and last label under the line, for glyphs that speak for themselves. */
    labels?: "all" | "ends";
}
/** A place on an ordered scale: much worse to much better, or a row of faces. Starts with nothing chosen. */
export declare function StepSlider(props: StepSliderProps): import("react").JSX.Element;
export {};
