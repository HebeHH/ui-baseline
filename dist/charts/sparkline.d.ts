import "ui-baseline/css/chart.css";
import { type FormatSpec } from "../lib/format.js";
export interface SparklineProps {
    values: (number | null)[];
    /** What it shows: "Health spending, 2018 to 2026". Read aloud with the first and last figure. */
    label: string;
    format?: FormatSpec;
    /** Colour slot, 0 to 7. */
    color?: number;
    height?: number;
    zero?: boolean;
    /** A dot on the latest figure. Default true. */
    end?: boolean;
    className?: string;
}
/** The shape of a trend in a line of text, a card or a table cell. No axes, no hover: put the figure beside it. As wide as its box. */
export declare function Sparkline({ values, label, format, color, height, zero, end, className }: SparklineProps): import("react").JSX.Element;
