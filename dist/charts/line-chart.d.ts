import { type FormatSpec } from "../lib/format.js";
import { type Row } from "./geometry.js";
import { type ChartProps } from "./plot.js";
export interface Reference {
    y?: number; /** Or a moment. */
    x?: string | number;
    label: string;
}
export interface Annotation {
    x: string | number; /** Whose line the note is about; default the first. */
    series?: string;
    text: string;
}
export interface LineChartProps extends ChartProps {
    /** Field for the horizontal axis. Numbers are spaced by value, anything else evenly in the order given. */
    x: string;
    /** Field for the figure. */
    y: string;
    /** Field that splits the rows into lines. */
    series?: string;
    xFormat?: FormatSpec;
    height?: number;
    /** Start the axis at zero. Default true; false when small changes matter more than size. */
    zero?: boolean;
    /** Fixes the axis, so several charts can share one. */
    domain?: [number, number];
    references?: Reference[];
    annotations?: Annotation[];
    /** Name each line at its end. Default true. */
    endLabels?: boolean;
    /** Small: no end labels, first and last tick only. For small multiples. */
    compact?: boolean;
}
export interface SeriesModel {
    xs: {
        key: string;
        label: string;
        f: number;
    }[];
    get: (series: string, x: number) => number | null;
}
/** Turns long rows into a grid of series by x. */
export declare function gridOf(data: Row[], x: string, y: string, series: string | undefined, xFormat?: FormatSpec): SeriesModel;
export declare const nearestX: (xs: SeriesModel["xs"], f: number) => number;
/** Change over time, one line per series, each named at its end. */
export declare function LineChart(props: LineChartProps): import("react").JSX.Element;
/** One row per x, one column per series. */
export declare function gridTable(all: string[], shown: string[], grid: SeriesModel, x: string, y: string, format: FormatSpec | undefined): {
    columns: ({
        key: string;
        label: string;
        format: FormatSpec;
    } | {
        key: string;
        label: string;
    })[];
    rows: any[];
};
export declare function describe(all: string[], shown: string[], grid: SeriesModel, fmt: (v: number) => string): string;
