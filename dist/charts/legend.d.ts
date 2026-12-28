import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import { type FormatSpec } from "../lib/format.js";
import { type Persist } from "../state/index.js";
export interface LegendItem {
    id: string;
    label?: string;
    /** A colour value: series(i) or fill(i) from lib/chart-theme. */
    color: string;
    /** Number shown at the end of the row in the list and overlay layouts. */
    value?: number;
    /** box for areas and bars, line for lines, dot for points, ring for the hollow end of a range. */
    shape?: "box" | "line" | "dot" | "ring";
}
export interface LegendProps {
    items: LegendItem[];
    /** row: a wrapping line above a simple chart. list: one per line beside it, with values. overlay: a folding card over the plot's corner, for 7 or more. */
    layout?: "row" | "list" | "overlay";
    title?: string;
    format?: FormatSpec;
    /**
     * What pressing an item does. "hide" keeps a list of hidden ids, "highlight" keeps one id or null.
     * With `bind`, a chart that names the same store (`bindHidden` or `bind`) follows. Default: hide when bound, else nothing.
     */
    action?: "hide" | "highlight" | "none";
    value?: string[] | string | null;
    defaultValue?: string[] | string | null;
    onValueChange?: (value: string[] | string | null) => void;
    bind?: string;
    persist?: Persist;
    /** Overlay only: start open. Default true. */
    open?: boolean;
    className?: string;
}
/** One legend for every chart. Without JavaScript the items are plain text; with it they can be pressed. */
export declare function Legend({ items, layout, title, format, action, value, defaultValue, onValueChange, bind, persist, open, className }: LegendProps): import("react").JSX.Element;
