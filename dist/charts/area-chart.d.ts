import { type FormatSpec } from "../lib/format.js";
import { type ChartProps } from "./plot.js";
export interface AreaChartProps extends ChartProps {
    x: string;
    y: string;
    series?: string;
    xFormat?: FormatSpec;
    height?: number;
    /** stacked: amounts that add up. share: each as a part of 100%. */
    mode?: "stacked" | "share";
    domain?: [number, number];
    endLabels?: boolean;
    compact?: boolean;
}
/** Parts of a whole over time. The first series sits on the baseline, where change is easiest to read, so put the important one first. */
export declare function AreaChart(props: AreaChartProps): import("react").JSX.Element;
