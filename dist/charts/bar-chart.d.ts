import { type ChartProps } from "./plot.js";
export interface BarChartProps extends ChartProps {
    /** Field with the name of each bar. */
    label: string;
    /** Field with its figure. */
    value: string;
    /** Field that splits each bar into parts. */
    series?: string;
    /** With `series`: parts end to end, or side by side. */
    layout?: "stacked" | "grouped";
    /** Field that colours whole bars, such as the sector a ministry belongs to. */
    colorBy?: string;
    /** Default horizontal, which has room for real names. Vertical suits a few short ones, or years. */
    orientation?: "horizontal" | "vertical";
    /** Default: largest first when horizontal, the data's own order when vertical. */
    sort?: "desc" | "asc" | "none";
    /** Keep this many and add the rest up in one bar. */
    limit?: number;
    /** Figures at the end of the bars (default), inside them where they fit, or none. */
    values?: "beside" | "inside" | "none";
    /** Vertical only. A horizontal chart is as tall as its bars need. */
    height?: number;
    /** Thickness of a horizontal bar, in px. */
    barSize?: number;
    /**
     * Horizontal only: room for the names, in px, instead of what the longest one needs. Two charts with the same
     * `labelWidth`, `domain` and width then draw a million at the same length.
     */
    labelWidth?: number;
    /** The figures are changes: gains get a "+". */
    signed?: boolean;
    /** Fixes the scale, so several charts can share one. It always includes 0. */
    domain?: [number, number];
    compact?: boolean;
}
export interface Part {
    s: string;
    v: number;
    a: number;
    b: number;
}
/** Amounts by name. Always from zero. */
export declare function BarChart(props: BarChartProps): import("react").JSX.Element;
/** Rows with names: beside the bars where there is room, above them on a phone. Shared with the dot plot. */
export declare function rowLayout(names: string[], kind: "narrow" | "wide", thick: number, left: number, labelWidth?: number): {
    ml: number;
    lines: string[][];
    tops: number[];
    marks: number[];
    heights: number[];
    height: number;
};
