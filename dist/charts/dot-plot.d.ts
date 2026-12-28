import { type ChartProps } from "./plot.js";
export interface DotPlotProps extends ChartProps {
    /** Field with the name of each row. */
    label: string;
    /** Field with the end, or the only, figure. */
    to: string;
    /** Field with the start figure. Without it each row is a single dot. */
    from?: string;
    /** What the two ends are, for the key and the table: "2022", "2026". */
    fromName?: string;
    toName?: string;
    /** Field that colours the rows. */
    colorBy?: string;
    /** change: by how much each moved. Default: by the end figure, largest first. */
    sort?: "to" | "from" | "change" | "none";
    /** Start the scale at zero. Default false: dots show position, not length, so they don't need it. */
    zero?: boolean;
    domain?: [number, number];
}
/** Before and after, or low and high: a hollow dot, a line and a solid dot per row, each with its figure. */
export declare function DotPlot(props: DotPlotProps): import("react").JSX.Element;
