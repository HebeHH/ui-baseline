import { type FormatSpec } from "../lib/format.js";
import { type ChartProps } from "./plot.js";
export interface ScatterChartProps extends ChartProps {
    /** Numeric fields for the two axes. */
    x: string;
    y: string;
    /** Field with each point's name. */
    label: string;
    /** Numeric field for the area of the dot. */
    size?: string;
    /** Field that colours the points. */
    series?: string;
    /** `format` is for y. */
    xFormat?: FormatSpec;
    sizeFormat?: FormatSpec;
    /** What each axis measures, with its unit. */
    xLabel?: string;
    yLabel?: string;
    sizeLabel?: string;
    /** log for figures that span more than about two powers of ten. Needs values above 0. */
    xScale?: "linear" | "log";
    yScale?: "linear" | "log";
    /** Start both linear axes at zero. Default false. */
    zero?: boolean;
    /** Straight line of best fit (on log axes, fitted to the logs). */
    trend?: boolean;
    trendLabel?: string;
    /** auto names as many points as fit, biggest first; a list names only those. */
    labels?: "auto" | "none" | string[];
    height?: number;
}
/** Two measures against each other, one dot per thing. */
export declare function ScatterChart(props: ScatterChartProps): import("react").JSX.Element;
